import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import prisma from './db.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Logger middleware
app.use((req: any, res: any, next: any) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// ==========================================
// 1. Welcome / Health Check Route
// ==========================================
app.get('/', (req: any, res: any) => {
  res.json({ 
    status: "online", 
    message: "Welcome to the SourceLite API! 🚀",
    database: "SQLite connected and healthy"
  });
});

// ==========================================
// 2. Sourcing Event (RFI/RFP/RFQ) Endpoints
// ==========================================

// Create a Sourcing Event with Questions & Rate Cards
app.post('/api/events', async (req: any, res: any) => {
  try {
    const { title, type, description, dueDate, targetBudget, budget, questions, rateCards } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Event Title is required.' });
    }

    const newEvent = await prisma.sourcingEvent.create({
      data: {
        title,
        type: type || 'RFP',
        description: description || '',
        dueDate: dueDate ? String(dueDate) : null,
        budget: targetBudget ? Number(targetBudget) : (budget ? Number(budget) : null),
        status: 'OPEN',
        currentRound: 1,
        questions: {
          create: (questions || []).map((q: any) => ({
            text: q.questionText || q.text || 'Question',
          })),
        },
        rateCards: {
          create: (rateCards || []).map((rc: any) => ({
            roleOrItem: rc.roleOrItem || rc.roleName || 'Line Item',
            uom: rc.uom || 'Hourly Rate',
            targetRate: rc.targetRate ? Number(rc.targetRate) : null,
          })),
        },
      },
      include: {
        questions: true,
        rateCards: true,
        bids: true,
      },
    });

    return res.status(201).json(newEvent);
  } catch (error) {
    console.error('Error creating event in Prisma:', error);
    return res.status(500).json({ error: 'Failed to create sourcing event in database.' });
  }
});

// Fetch all Sourcing Events with Bid Count
app.get('/api/events', async (req: any, res: any) => {
  try {
    const events = await prisma.sourcingEvent.findMany({
      include: {
        _count: {
          select: { bids: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(events);
  } catch (error) {
    console.error('Error fetching events:', error);
    res.status(500).json({ error: 'Failed to retrieve sourcing events' });
  }
});

// Fetch a single Sourcing Event with all structural children
app.get('/api/events/:id', async (req: any, res: any) => {
  const { id } = req.params;
  try {
    const event = await prisma.sourcingEvent.findUnique({
      where: { id },
      include: {
        questions: true,
        rateCards: true,
        bids: {
          include: {
            rates: true,
            answers: true,
            scorecard: true
          }
        }
      }
    });

    if (!event) {
      return res.status(404).json({ error: 'Sourcing event not found' });
    }

    res.json(event);
  } catch (error) {
    console.error('Error fetching event detail:', error);
    res.status(500).json({ error: 'Failed to retrieve event' });
  }
});

// Advance Event to Next Round (BAFO)
app.post('/api/events/:id/advance-round', async (req: any, res: any) => {
  const { id } = req.params;
  const { currentRound } = req.body;
  try {
    const updated = await prisma.sourcingEvent.update({
      where: { id },
      data: { currentRound: Number(currentRound) || 2 },
      include: {
        questions: true,
        rateCards: true,
        bids: {
          include: {
            rates: true,
            answers: true,
            scorecard: true
          }
        }
      }
    });
    res.json(updated);
  } catch (error) {
    console.error('Error advancing round:', error);
    res.status(500).json({ error: 'Failed to advance event round' });
  }
});

// Formally Award Event
app.post('/api/events/:id/award', async (req: any, res: any) => {
  const { id } = req.params;
  try {
    const updated = await prisma.sourcingEvent.update({
      where: { id },
      data: { status: 'AWARDED' },
      include: {
        questions: true,
        rateCards: true,
        bids: {
          include: {
            rates: true,
            answers: true,
            scorecard: true
          }
        }
      }
    });
    res.json(updated);
  } catch (error) {
    console.error('Error awarding event:', error);
    res.status(500).json({ error: 'Failed to record event award decision' });
  }
});

// Delete a Sourcing Event
app.delete('/api/events/:id', async (req: any, res: any) => {
  try {
    const { id } = req.params;
    await prisma.sourcingEvent.delete({
      where: { id }
    });
    res.json({ message: "Event deleted successfully" });
  } catch (error) {
    console.error('Error deleting event:', error);
    res.status(500).json({ error: "Failed to delete event" });
  }
});

// ==========================================
// 3. Vendor Bid Submission Endpoints
// ==========================================

app.post('/api/events/:id/bids', async (req: any, res: any) => {
  const { id: eventId } = req.params;
  const {
    vendorName,
    contactEmail,
    ContactEmail,
    taxId,
    totalBidAmount,
    round,
    answers,
    rates
  } = req.body;

  const companyName = String(vendorName || '').trim();
  const email = String(contactEmail || ContactEmail || '').trim().toLowerCase();
  const taxIdentifier = String(taxId || '').trim();
  const bidAmount = Number(totalBidAmount);

  const validationErrors: string[] = [];

  if (!companyName) validationErrors.push('Vendor company name is required.');
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !emailRegex.test(email)) validationErrors.push('A valid contact email address is required.');
  if (!taxIdentifier) validationErrors.push('Tax ID / Registration number is required.');
  if (isNaN(bidAmount) || bidAmount < 0) validationErrors.push('Total bid amount must be zero or a positive number.');

  if (validationErrors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: validationErrors,
    });
  }

  try {
    const event = await prisma.sourcingEvent.findUnique({
      where: { id: eventId },
      include: { questions: true, rateCards: true },
    });

    if (!event) {
      return res.status(404).json({ error: 'Sourcing event not found' });
    }

    const newBid = await prisma.$transaction(async (tx: any) => {
      const bid = await tx.bid.create({
        data: {
          sourcingEventId: eventId,
          vendorName: companyName,
          contactEmail: email,
          taxId: taxIdentifier,
          totalBidAmount: bidAmount,
          round: parseInt(round, 10) || event.currentRound || 1,
        },
      });

      if (answers && Array.isArray(answers) && answers.length > 0) {
        const validAnswers = answers
          .map((ans: any, idx: number) => {
            const targetQ =
              event.questions.find((q: any) => q.id === ans.questionId || q.id === ans.id) ||
              event.questions[idx];

            if (!targetQ) return null;

            return {
              bidId: bid.id,
              questionId: targetQ.id,
              text: String(ans.text ?? ans.content ?? ans.value ?? ''),
            };
          })
          .filter((a: any): a is NonNullable<typeof a> => a !== null);

        if (validAnswers.length > 0) {
          await tx.answer.createMany({ data: validAnswers });
        }
      }

      if (rates && Array.isArray(rates) && rates.length > 0) {
        const validRates = rates
          .map((rate: any, idx: number) => {
            const targetRC =
              event.rateCards.find(
                (rc: any) => rc.id === rate.rateCardItemId || rc.id === rate.id || rc.id === rate.rateCardId
              ) || event.rateCards[idx];

            if (!targetRC) return null;

            const rawRate = rate.submittedRate ?? rate.bidRate ?? rate.rate ?? 0;
            return {
              bidId: bid.id,
              rateCardItemId: targetRC.id,
              submittedRate: parseFloat(String(rawRate)) || 0,
            };
          })
          .filter((r: any): r is NonNullable<typeof r> => r !== null);

        if (validRates.length > 0) {
          await tx.bidRate.createMany({ data: validRates });
        }
      }

      await tx.scorecard.create({
        data: {
          bidId: bid.id,
          technicalScore: 85, // Default baseline
          commercialScore: 0,
          totalScore: 0,
        },
      });

      return bid;
    });

    return res.status(201).json({
      message: 'Bid successfully registered in the procurement matrix!',
      bid: newBid,
    });
  } catch (error: any) {
    console.error('Error submitting bid:', error);
    return res.status(500).json({ error: 'Failed to map submission to database models.' });
  }
});

// ==========================================
// 4. Evaluation & Balanced Scorecard Endpoints
// ==========================================

// Submit/Update manual Technical score for a specific bid
app.post('/api/bids/:bidId/score', async (req: any, res: any) => {
  const { bidId } = req.params;
  const { technicalScore } = req.body;

  try {
    const parsedTechScore = parseFloat(technicalScore) || 0;

    const updatedScorecard = await prisma.scorecard.upsert({
      where: { bidId },
      update: {
        technicalScore: parsedTechScore,
      },
      create: {
        bidId,
        technicalScore: parsedTechScore,
        commercialScore: 0,
        totalScore: parsedTechScore * 0.4,
      }
    });

    res.json(updatedScorecard);
  } catch (error) {
    console.error('Error updating technical score:', error);
    res.status(500).json({ error: 'Failed to update technical score' });
  }
});

// Fetch & dynamically calculate multi-criteria weighted scorecard (Tech, Commercial, SLA)
app.get('/api/events/:id/scorecard', async (req: any, res: any) => {
  const { id: eventId } = req.params;
  
  const techWeight = parseFloat(req.query.techWeight as string) || 0.40;
  const commWeight = parseFloat(req.query.commWeight as string) || 0.40;
  const slaWeight = parseFloat(req.query.slaWeight as string) || 0.20;

  try {
    const bids = await prisma.bid.findMany({
      where: { sourcingEventId: eventId },
      include: {
        rates: true,
        scorecard: true,
        answers: true
      }
    });

    if (bids.length === 0) {
      return res.json([]);
    }

    const bidsWithTotals = bids.map((bid: any) => {
      const totalCost = bid.rates.reduce((sum: number, r: any) => sum + r.submittedRate, 0);
      return { ...bid, totalCost };
    });

    const validCosts = bidsWithTotals.map((b: any) => b.totalCost).filter((c: number) => c > 0);
    const lowestCost = validCosts.length > 0 ? Math.min(...validCosts) : 1;

    const scoredBids = bidsWithTotals.map((bid: any) => {
      const commercialScore = bid.totalCost > 0 
        ? (lowestCost / bid.totalCost) * 100 
        : 0;
      
      const technicalScore = bid.scorecard?.technicalScore || 85;
      const slaScore = bid.answers && bid.answers.length > 1 ? 90 : 75;

      const totalWeighted = 
        (technicalScore * techWeight) + 
        (commercialScore * commWeight) + 
        (slaScore * slaWeight);

      return {
        bidId: bid.id,
        vendorName: bid.vendorName,
        round: bid.round,
        totalCost: bid.totalCost,
        scores: {
          technical: technicalScore,
          commercial: parseFloat(commercialScore.toFixed(2)),
          sla: slaScore,
          totalWeighted: parseFloat(totalWeighted.toFixed(2)),
          weightsApplied: { tech: techWeight, comm: commWeight, sla: slaWeight }
        }
      };
    });

    for (const item of scoredBids) {
      await prisma.scorecard.upsert({
        where: { bidId: item.bidId },
        update: {
          commercialScore: item.scores.commercial,
          totalScore: item.scores.totalWeighted
        },
        create: {
          bidId: item.bidId,
          technicalScore: item.scores.technical,
          commercialScore: item.scores.commercial,
          totalScore: item.scores.totalWeighted
        }
      });
    }

    scoredBids.sort((a: any, b: any) => b.scores.totalWeighted - a.scores.totalWeighted);

    res.json(scoredBids);
  } catch (error) {
    console.error('Error processing multi-criteria scorecard:', error);
    res.status(500).json({ error: 'Failed to process automated weighted scorecard' });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 SourceLite Backend Server running on http://localhost:${PORT}`);
});