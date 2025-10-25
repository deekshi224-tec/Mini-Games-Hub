// Updated script.js with API integration

const API_BASE = 'http://localhost:3000/api';

// site helpers: localStorage theme helper (keeping theme in localStorage)
const storage = {
  get(key, def){
    try{const v=localStorage.getItem(key);return v?JSON.parse(v):def}catch(e){return def}
  },
  set(key,val){try{localStorage.setItem(key,JSON.stringify(val))}catch(e){}}
}

// Save score to database via API
async function saveScore(game,score){
  try {
    const response = await fetch(`${API_BASE}/scores/save`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({ game, score })
    });
    
    const data = await response.json();
    
    if (!data.success) {
      console.warn('Score save failed:', data.message);
      // Fallback to localStorage if API fails
      saveScoreLocal(game, score);
    }
    
    return data;
  } catch (error) {
    console.error('Error saving score:', error);
    // Fallback to localStorage if API fails
    saveScoreLocal(game, score);
    return { success: false, message: 'Network error' };
  }
}

// Fallback: Save to localStorage
function saveScoreLocal(game,score) {
  const key=`mini-games:${game}:highscores`;
  const arr=storage.get(key,[]);
  arr.push({score,when:Date.now()});
  arr.sort((a,b)=>b.score-a.score);
  storage.set(key,arr.slice(0,10));
}

// Get scores from database via API
async function getScores(game){
  try {
    const response = await fetch(`${API_BASE}/scores/game/${game}`, {
      credentials: 'include'
    });
    
    const data = await response.json();
    
    if (data.success) {
      return data.scores.map(s => ({ score: s.score, when: s.timestamp }));
    } else {
      // Fallback to localStorage
      return getScoresLocal(game);
    }
  } catch (error) {
    console.error('Error getting scores:', error);
    // Fallback to localStorage
    return getScoresLocal(game);
  }
}

// Fallback: Get from localStorage
function getScoresLocal(game) {
  return storage.get(`mini-games:${game}:highscores`,[]);
}

// Expose to pages
window.MG = {saveScore,getScores};


// --- GLOBAL THEME LOGIC ---

const themeToggle = document.getElementById('theme-toggle');
const body = document.body;
const THEME_KEY = 'mini-games:theme';

function setTheme(mode) {
    if (mode === 'light') {
        body.classList.add('light-mode');
        // Check if the toggle button exists before trying to update its text
        if (themeToggle) themeToggle.textContent = '☀️'; 
        storage.set(THEME_KEY, 'light');
    } else {
        body.classList.remove('light-mode');
        if (themeToggle) themeToggle.textContent = '🌙';
        storage.set(THEME_KEY, 'dark');
    }
}

function toggleTheme() {
    const isLight = body.classList.contains('light-mode');
    setTheme(isLight ? 'dark' : 'light');
}

// 1. Always apply the saved theme on load for ALL pages
const savedTheme = storage.get(THEME_KEY, 'dark'); // Default to dark
setTheme(savedTheme);

// 2. Only attach the click listener if the button exists (on index.html)
if (themeToggle) {
    themeToggle.addEventListener('click', toggleTheme);
}