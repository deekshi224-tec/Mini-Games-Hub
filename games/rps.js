const resultEl = document.getElementById('result');
const scoreEl = document.getElementById('rpsScore');
const historyEl = document.getElementById('history');
const choicesEl = document.getElementById('choices');

let playerScore = 0;
let computerScore = 0;

const choices = ['rock', 'paper', 'scissors'];
const choiceMap = {
    'rock': '✊',
    'paper': '✋',
    'scissors': '✌️'
};

function getComputerChoice() {
    const randomIndex = Math.floor(Math.random() * 3);
    return choices[randomIndex];
}

function getResult(player, computer) {
    if (player === computer) {
        return 'draw';
    }
    if (
        (player === 'rock' && computer === 'scissors') ||
        (player === 'paper' && computer === 'rock') ||
        (player === 'scissors' && computer === 'paper')
    ) {
        return 'win';
    }
    return 'lose';
}

function updateScoreboard() {
    scoreEl.textContent = `You: ${playerScore} | CPU: ${computerScore}`;
}

function saveRPSScore() {
    // Save player wins as the score
    window.MG && window.MG.saveScore('rps', playerScore);
}

function playRound(playerChoice) {
    const computerChoice = getComputerChoice();
    const result = getResult(playerChoice, computerChoice);

    let message;
    let color;

    if (result === 'win') {
        playerScore++;
        message = 'You WIN!';
        color = 'var(--accent)';
    } else if (result === 'lose') {
        computerScore++;
        message = 'You lose.';
        color = '#e24';
    } else {
        message = 'It\'s a DRAW.';
        color = 'var(--muted)';
    }

    resultEl.innerHTML = `
        <span style="font-size:36px;">${choiceMap[playerChoice]} vs ${choiceMap[computerChoice]}</span>
        <p style="color:${color}; font-weight:bold; margin-top:5px;">${message}</p>
    `;

    // Add to history
    const historyItem = document.createElement('div');
    historyItem.textContent = `${choiceMap[playerChoice]} vs ${choiceMap[computerChoice]} - ${message}`;
    historyItem.style.color = color;
    historyEl.prepend(historyItem); // Add new item to the top

    updateScoreboard();
    saveRPSScore();
}

// Create the choice buttons and attach listeners
choices.forEach(choice => {
    const button = document.createElement('button');
    button.classList.add('btn');
    button.textContent = choiceMap[choice];
    button.title = choice;
    button.style.fontSize = '24px';
    button.style.padding = '10px 18px';
    button.style.margin = '0 5px';
    button.onclick = () => playRound(choice);
    choicesEl.appendChild(button);
});

// Initial setup
updateScoreboard();