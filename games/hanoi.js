const poleEls = [
    document.getElementById('pole-0'), 
    document.getElementById('pole-1'),
    document.getElementById('pole-2')
];
const movesEl = document.getElementById('moves');
const statusEl = document.getElementById('status');
const solveBtn = document.getElementById('solveBtn');
const resetBtn = document.getElementById('resetBtn');

const NUM_DISKS = 4; 
let poles = []; // Array of arrays: [[4, 3, 2, 1], [], []]
let moves = 0;
let selectedDiskSize = null; // Store the size of the selected disk (1, 2, 3, 4)
let sourcePoleIndex = null;  // Store the index of the pole the disk came from

// --- Game Initialization and Rendering ---

function resetGame() {
    poles = [];
    for (let i = 0; i < 3; i++) {
        poles[i] = [];
    }
    for (let i = NUM_DISKS; i >= 1; i--) {
        poles[0].push(i);
    }
    moves = 0;
    selectedDiskSize = null;
    sourcePoleIndex = null;
    movesEl.textContent = 0;
    statusEl.textContent = 'Click the top disk of a pole to select it.';
    solveBtn.disabled = false;
    render();
}

function render() {
    poleEls.forEach((poleEl, poleIndex) => {
        poleEl.innerHTML = '';
        poles[poleIndex].forEach((diskSize, diskIndex) => {
            const disk = document.createElement('div');
            disk.classList.add('disk');
            disk.style.width = `${30 + diskSize * 20}px`;
            disk.dataset.size = diskSize;
            
            // Highlight selected disk
            if (diskSize === selectedDiskSize && poleIndex === sourcePoleIndex) {
                 disk.style.transform = 'translateY(-20px)';
                 disk.style.opacity = '0.8';
            }
            poleEl.appendChild(disk);
        });
    });
}

// --- User Interaction FIX ---

function handleBoardClick(e) {
    if (solveBtn.disabled) return;
    
    // Determine which element was clicked: a pole or a disk
    let targetEl = e.target.closest('.pole');
    if (!targetEl) return; // Clicked outside the board

    const targetPoleIndex = parseInt(targetEl.dataset.index);
    const topDiskSize = poles[targetPoleIndex].length > 0 ? poles[targetPoleIndex][poles[targetPoleIndex].length - 1] : 0;
    
    // --- Phase 1: SELECTION (Clicking a disk or a pole with disks) ---
    if (selectedDiskSize === null) {
        // Find the specific disk element that was clicked
        let clickedDiskEl = e.target.closest('.disk'); 

        // Check if the click was on the top disk
        if (clickedDiskEl && parseInt(clickedDiskEl.dataset.size) === topDiskSize) {
            selectedDiskSize = topDiskSize;
            sourcePoleIndex = targetPoleIndex;
            statusEl.textContent = `Disk ${selectedDiskSize} selected. Click target pole.`;
            render();
        } else if (targetPoleIndex !== sourcePoleIndex) {
             // Clicked an empty spot on a pole or a non-top disk
             statusEl.textContent = 'You can only select the top disk of a pole.';
        }
        return;
    }

    // --- Phase 2: DROPPING (Clicking a pole to move to) ---
    
    // 1. Clicked the source pole again: Deselect
    if (targetPoleIndex === sourcePoleIndex) {
        selectedDiskSize = null;
        sourcePoleIndex = null;
        statusEl.textContent = 'Selection canceled. Click a disk to select.';
        render();
        return;
    }
    
    // 2. Check rule 2: Larger disk cannot be placed on smaller disk
    if (topDiskSize !== 0 && selectedDiskSize > topDiskSize) {
        statusEl.textContent = 'Invalid move: Cannot place a larger disk on a smaller one.';
    } else {
        // Valid move: Perform the transfer
        poles[sourcePoleIndex].pop();
        poles[targetPoleIndex].push(selectedDiskSize);
        moves++;
        movesEl.textContent = moves;

        selectedDiskSize = null;
        sourcePoleIndex = null;
        
        // Check win condition
        if (poles[2].length === NUM_DISKS) {
            statusEl.textContent = `🎉 You solved it in ${moves} moves!`;
            window.MG && window.MG.saveScore('hanoi', moves * -1); 
        } else {
            statusEl.textContent = 'Move successful. Click a disk to select.';
        }
    }
    render();
}

// --- Recursive Solver (Remains the same) ---

async function solveHanoi(n, source, destination, auxiliary) {
    if (n === 0) return;
    await solveHanoi(n - 1, source, auxiliary, destination);
    await autoMoveDisk(source, destination);
    await solveHanoi(n - 1, auxiliary, destination, source);
}

function autoMoveDisk(sourceIndex, destinationIndex) {
    return new Promise(resolve => {
        const diskSize = poles[sourceIndex].pop();
        poles[destinationIndex].push(diskSize);
        
        moves++;
        movesEl.textContent = moves;
        render();
        if (poles[2].length === NUM_DISKS) {
             statusEl.textContent = `🤖 Solver finished in ${moves} moves!`;
        }
        setTimeout(resolve, 300); 
    });
}

async function startSolver() {
    if (poles[2].length === NUM_DISKS) {
        statusEl.textContent = 'Puzzle already solved! Reset to try again.';
        return;
    }

    solveBtn.disabled = true;
    resetBtn.disabled = true;
    statusEl.textContent = '🤖 Solving in progress...';
    await solveHanoi(NUM_DISKS, 0, 2, 1); 
    solveBtn.disabled = false;
    resetBtn.disabled = false;
}

// --- Initialization ---
poleEls.forEach(pole => {
    // Attach the main click handler to the pole elements
    pole.addEventListener('click', handleBoardClick);
});

resetBtn.addEventListener('click', resetGame);
solveBtn.addEventListener('click', startSolver);
window.onload = resetGame;