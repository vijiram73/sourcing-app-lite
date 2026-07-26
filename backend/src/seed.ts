import prisma from './db.js';

async function main() {
  console.log("Wiping old database entries...");
  await prisma.scorecard.deleteMany();
  await prisma.bidRate.deleteMany();
  await prisma.answer.deleteMany();
  await prisma.bid.deleteMany();
  await prisma.question.deleteMany();
  await prisma.rateCardItem.deleteMany();
  await prisma.sourcingEvent.deleteMany();

  console.log("Creating Sourcing Event...");
  const event = await prisma.sourcingEvent.create({
    data: {
      title: "Enterprise Cloud Migration RFP",
      description: "Sourcing certified cloud engineers and architects for our 2026 multi-region database migration.",
      type: "RFP",
      status: "OPEN",
      questions: {
        create: [
          { text: "What is your team's average onboarding and transition time?" },
          { text: "Describe your experience managing AWS multi-region failovers." }
        ]
      },
      rateCards: {
        create: [
          { roleOrItem: "Senior Cloud Architect", uom: "Hourly Rate", targetRate: 160.00 },
          { roleOrItem: "DevOps Engineer", uom: "Hourly Rate", targetRate: 120.00 }
        ]
      }
    },
    include: {
      questions: true,
      rateCards: true
    }
  });

  const question1 = event.questions[0];
  const question2 = event.questions[1];
  const architectItem = event.rateCards.find(r => r.roleOrItem === "Senior Cloud Architect")!;
  const devopsItem = event.rateCards.find(r => r.roleOrItem === "DevOps Engineer")!;

  console.log("Submitting Bid for Vendor A (Premium Choice)...");
  const bidA = await prisma.bid.create({
    data: {
      sourcingEventId: event.id,
      vendorName: "Apex Cloud Solutions",
      round: 1,
      answers: {
        create: [
          { questionId: question1.id, text: "We can fully staff and onboard a team in under 10 business days." },
          { questionId: question2.id, text: "Over 40 active enterprise deployments managed using Terraform across US-East and EU-West." }
        ]
      },
      rates: {
        create: [
          { rateCardItemId: architectItem.id, submittedRate: 155.00 }, // Under target cap
          { rateCardItemId: devopsItem.id, submittedRate: 115.00 }      // Under target cap
        ]
      },
      scorecard: {
        create: {
          technicalScore: 92.00, // Elite technical score
          commercialScore: 0,
          totalScore: 0
        }
      }
    }
  });

  console.log("Submitting Bid for Vendor B (Budget Choice)...");
  const bidB = await prisma.bid.create({
    data: {
      sourcingEventId: event.id,
      vendorName: "ValueSystems Integrators",
      round: 1,
      answers: {
        create: [
          { questionId: question1.id, text: "Onboarding takes approximately 3 to 4 weeks depending on security checks." },
          { questionId: question2.id, text: "Standard single-region failovers supported. Multi-region is on our roadmap." }
        ]
      },
      rates: {
        create: [
          { rateCardItemId: architectItem.id, submittedRate: 130.00 }, // Highly competitive price
          { rateCardItemId: devopsItem.id, submittedRate: 95.00 }       // Highly competitive price
        ]
      },
      scorecard: {
        create: {
          technicalScore: 70.00, // Average technical score
          commercialScore: 0,
          totalScore: 0
        }
      }
    }
  });

  console.log("Database seeded successfully! 🌱");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });