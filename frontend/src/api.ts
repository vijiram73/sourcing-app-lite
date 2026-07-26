const API_BASE_URL = 'https://sourcelite-backend-xxxx.onrender.com/api';

// Look closely: the 'export' keyword is right here:
export interface SourcingEvent {
  id: string;
  title: string;
  type: string;
  status: string;
  createdAt: string;
}

export const sourcingApi = {
  getEvents: async (): Promise<SourcingEvent[]> => {
    const response = await fetch(`${API_BASE_URL}/events`);
    if (!response.ok) throw new Error('Failed to fetch events');
    return response.json();

    async (id: string) => {
    const response = await fetch(`${API_BASE_URL}/events/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('Failed to delete event');
    return response.json();
  }
  },
  
  createEvent: async (data: any) => {
    const response = await fetch(`${API_BASE_URL}/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return response.json();
  }
};

getEventById: async (id: string): Promise<SourcingEvent> => {
    const response = await fetch(`${API_BASE_URL}/events/${id}`);
    if (!response.ok) throw new Error('Failed to fetch event');
    return response.json();
  }