const API_BASE_URL = window.location.hostname === 'localhost'
  ? 'http://localhost:5000'
  : 'https://sourcelite-backend.onrender.com'; // Replace with your actual Render URL

export default API_BASE_URL;