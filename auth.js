// auth.js - Updated to use API

const API_BASE = 'http://localhost:3000/api';

// --- Authentication Logic ---

async function registerUser(username, password) {
    try {
        const response = await fetch(`${API_BASE}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();
        
        // Handle database connection errors
        if (data.error === 'SERVICE_UNAVAILABLE') {
            return { 
                success: false, 
                message: 'Database unavailable. Please contact administrator or try again later.' 
            };
        }
        
        return data;
    } catch (error) {
        console.error('Register error:', error);
        return { success: false, message: 'Network error. Please check your connection and try again.' };
    }
}

async function loginUser(username, password) {
    try {
        const response = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();
        
        // Handle database connection errors
        if (data.error === 'SERVICE_UNAVAILABLE') {
            return { 
                success: false, 
                message: 'Database unavailable. Please contact administrator or try again later.' 
            };
        }
        
        if (data.success) {
            // Store username in localStorage for quick access
            localStorage.setItem('minigame_currentUser', username);
        }
        
        return data;
    } catch (error) {
        console.error('Login error:', error);
        return { success: false, message: 'Network error. Please check your connection and try again.' };
    }
}

window.logoutUser = async function() { // Make global for use in HTML onclick
    try {
        await fetch(`${API_BASE}/auth/logout`, {
            method: 'POST',
            credentials: 'include'
        });
        
        localStorage.removeItem('minigame_currentUser');
        window.location.href = 'login.html';
    } catch (error) {
        console.error('Logout error:', error);
        localStorage.removeItem('minigame_currentUser');
        window.location.href = 'login.html';
    }
}

// Check if user is authenticated
async function checkAuth() {
    try {
        const response = await fetch(`${API_BASE}/auth/check`, {
            credentials: 'include'
        });
        const data = await response.json();
        
        if (data.loggedIn) {
            localStorage.setItem('minigame_currentUser', data.username);
            return data.username;
        } else {
            localStorage.removeItem('minigame_currentUser');
            return null;
        }
    } catch (error) {
        console.error('Auth check error:', error);
        return null;
    }
}

// --- Form Handler Functions ---

async function handleSignup(e) {
    e.preventDefault(); 
    
    const form = e.target;
    const username = form.username.value.trim();
    const password = form.password.value;
    const statusMessage = document.getElementById('statusMessage');

    if (username.length < 3 || password.length < 6) {
        statusMessage.textContent = 'Validation error: Username must be 3+ chars, Password 6+ chars.';
        statusMessage.style.color = 'red';
        return;
    }

    const result = await registerUser(username, password);
    
    statusMessage.textContent = result.message;
    statusMessage.style.color = result.success ? 'lightgreen' : 'red';
    
    if (result.success) {
        // Sign Up Success -> Redirect to Login Page
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 1500);
    }
}

async function handleLogin(e) {
    e.preventDefault();
    
    const form = e.target;
    const username = form.username.value.trim();
    const password = form.password.value;
    const statusMessage = document.getElementById('statusMessage');

    const result = await loginUser(username, password);
    
    statusMessage.textContent = result.message;
    statusMessage.style.color = result.success ? 'lightgreen' : 'red';
    
    if (result.success) {
        // Login Success -> Redirect to Dashboard Page
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 1000);
    }
}


// --- UI and Initialization ---

window.setupHeaderButtons = function() {
    const topbar = document.querySelector('.topbar'); 
    
    if (!topbar) return;

    const currentUser = localStorage.getItem('minigame_currentUser');
    
    // Check if the topbar already contains dynamic buttons (to avoid duplication)
    let existingStatus = topbar.querySelector('.user-status');
    if (existingStatus) existingStatus.remove();

    const statusDiv = document.createElement('div');
    statusDiv.classList.add('user-status');

    if (currentUser) {
        statusDiv.innerHTML = `
            Hello, <strong>${currentUser}</strong>!
            <button class="btn logout-btn" onclick="logoutUser()">Logout</button>
        `;
    } else {
        statusDiv.innerHTML = `
            <a href="login.html" class="btn">Login</a>
            <a href="signup.html" class="btn">Sign Up</a>
        `;
    }
    // Check if topbar already has content (like a back button or title)
    // If it's a simple container, replace content. If not, append.
    if (topbar.children.length === 0) {
        topbar.appendChild(statusDiv);
    } else {
        // Assuming topbar might have a title or back button, append the status
        topbar.appendChild(statusDiv);
    }
}

// CRITICAL FIX: Attach handlers to forms on page load
window.addEventListener('load', () => {
    const signupForm = document.getElementById('signupForm');
    const loginForm = document.getElementById('loginForm');

    if (signupForm) {
        signupForm.addEventListener('submit', handleSignup);
    }
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
});