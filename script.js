/**
 * BreathingApp - Guided Breathing Exercise
 * Supports: 4-7-8, Box breathing, 4-4-4-4 techniques
 */

// Breathing techniques configuration
const TECHNIQUES = {
    '4-7-8': {
        name: '4-7-8 Breathing',
        description: 'Inhale for 4 seconds, hold for 7 seconds, exhale for 8 seconds. Perfect for relaxation and sleep.',
        steps: [
            { phase: 'inhale', duration: 4, text: 'Inhale' },
            { phase: 'hold', duration: 7, text: 'Hold' },
            { phase: 'exhale', duration: 8, text: 'Exhale' }
        ]
    },
    'box': {
        name: 'Box Breathing',
        description: 'Inhale, hold, exhale, hold - all for 4 seconds each. Great for focus and stress management.',
        steps: [
            { phase: 'inhale', duration: 4, text: 'Inhale' },
            { phase: 'hold', duration: 4, text: 'Hold' },
            { phase: 'exhale', duration: 4, text: 'Exhale' },
            { phase: 'hold', duration: 4, text: 'Hold' }
        ]
    },
    '4-4-4-4': {
        name: '4-4-4-4 Breathing',
        description: 'Equal breathing pattern for balance and calm. Inhale and exhale for 4 seconds each.',
        steps: [
            { phase: 'inhale', duration: 4, text: 'Inhale' },
            { phase: 'hold', duration: 4, text: 'Hold' },
            { phase: 'exhale', duration: 4, text: 'Exhale' },
            { phase: 'hold', duration: 4, text: 'Hold' }
        ]
    }
};

// DOM Elements
const elements = {
    techniqueSelect: document.getElementById('technique'),
    durationSelect: document.getElementById('duration'),
    soundToggle: document.getElementById('soundEnabled'),
    breathingCircle: document.getElementById('breathingCircle'),
    breathingGlow: document.getElementById('breathingGlow'),
    breathText: document.getElementById('breathText'),
    timerDisplay: document.getElementById('timerDisplay'),
    startBtn: document.getElementById('startBtn'),
    stopBtn: document.getElementById('stopBtn'),
    techniqueInfo: document.getElementById('techniqueInfo'),
    sessionStats: document.getElementById('sessionStats'),
    statDuration: document.getElementById('statDuration'),
    statBreaths: document.getElementById('statBreaths'),
    statCycles: document.getElementById('statCycles')
};

// State
let state = {
    isRunning: false,
    currentStep: 0,
    timeRemaining: 0,
    sessionDuration: 0,
    breathCount: 0,
    cycleCount: 0,
    animationFrame: null,
    stepTimeout: null,
    audioContext: null
};

// Initialize
function init() {
    updateTechniqueInfo();
    elements.techniqueSelect.addEventListener('change', updateTechniqueInfo);
    elements.startBtn.addEventListener('click', startSession);
    elements.stopBtn.addEventListener('click', stopSession);
}

// Update technique info display
function updateTechniqueInfo() {
    const technique = TECHNIQUES[elements.techniqueSelect.value];
    elements.techniqueInfo.innerHTML = `
        <h3>${technique.name}</h3>
        <p>${technique.description}</p>
    `;
}

// Initialize audio context for sound cues
function initAudio() {
    if (!state.audioContext) {
        state.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
}

// Play sound cue using Web Audio API
function playSoundCue(frequency = 440, duration = 0.3, type = 'sine') {
    if (!elements.soundToggle.checked || !state.audioContext) return;

    const oscillator = state.audioContext.createOscillator();
    const gainNode = state.audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(state.audioContext.destination);

    oscillator.frequency.value = frequency;
    oscillator.type = type;

    gainNode.gain.setValueAtTime(0.3, state.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, state.audioContext.currentTime + duration);

    oscillator.start(state.audioContext.currentTime);
    oscillator.stop(state.audioContext.currentTime + duration);
}

// Play inhale sound (higher pitch)
function playInhaleSound() {
    playSoundCue(523.25, 0.4, 'sine'); // C5
}

// Play exhale sound (lower pitch)
function playExhaleSound() {
    playSoundCue(329.63, 0.5, 'sine'); // E4
}

// Play hold sound (gentle)
function playHoldSound() {
    playSoundCue(440, 0.2, 'triangle'); // A4
}

// Format time as MM:SS
function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

// Update timer display
function updateTimerDisplay() {
    elements.timerDisplay.textContent = formatTime(state.timeRemaining);
}

// Start breathing session
function startSession() {
    if (state.isRunning) return;

    initAudio();
    if (state.audioContext.state === 'suspended') {
        state.audioContext.resume();
    }

    state.isRunning = true;
    state.sessionDuration = parseInt(elements.durationSelect.value) * 60;
    state.timeRemaining = state.sessionDuration;
    state.breathCount = 0;
    state.cycleCount = 0;
    state.currentStep = 0;

    // Update UI
    elements.startBtn.disabled = true;
    elements.stopBtn.disabled = false;
    elements.techniqueSelect.disabled = true;
    elements.durationSelect.disabled = true;
    elements.sessionStats.style.display = 'none';
    elements.breathingGlow.classList.add('active');

    updateTimerDisplay();
    runBreathingCycle();
    startSessionTimer();
}

// Stop breathing session
function stopSession() {
    state.isRunning = false;

    // Clear timeouts
    if (state.stepTimeout) {
        clearTimeout(state.stepTimeout);
    }
    if (state.animationFrame) {
        cancelAnimationFrame(state.animationFrame);
    }

    // Reset UI
    elements.breathingCircle.className = 'breathing-circle';
    elements.breathingGlow.classList.remove('active');
    elements.breathText.textContent = 'Ready';
    elements.timerDisplay.textContent = '--:--';
    elements.startBtn.disabled = false;
    elements.stopBtn.disabled = true;
    elements.techniqueSelect.disabled = false;
    elements.durationSelect.disabled = false;

    // Show stats if session ran for at least 10 seconds
    if (state.sessionDuration - state.timeRemaining >= 10) {
        showSessionStats();
    }
}

// Run breathing cycle
function runBreathingCycle() {
    if (!state.isRunning) return;

    const technique = TECHNIQUES[elements.techniqueSelect.value];
    const step = technique.steps[state.currentStep];

    // Update UI for current step
    updateBreathingPhase(step);

    // Play sound cue
    if (step.phase === 'inhale') {
        playInhaleSound();
        state.breathCount++;
        if (state.currentStep === 0) {
            state.cycleCount++;
        }
    } else if (step.phase === 'exhale') {
        playExhaleSound();
    } else if (step.phase === 'hold') {
        playHoldSound();
    }

    // Schedule next step
    state.stepTimeout = setTimeout(() => {
        if (!state.isRunning) return;

        state.currentStep = (state.currentStep + 1) % technique.steps.length;
        runBreathingCycle();
    }, step.duration * 1000);
}

// Update breathing phase UI
function updateBreathingPhase(step) {
    // Remove all phase classes
    elements.breathingCircle.classList.remove('inhale', 'hold', 'exhale');

    // Add current phase class
    elements.breathingCircle.classList.add(step.phase);

    // Update text
    elements.breathText.textContent = step.text;

    // Add countdown animation for the phase
    animatePhaseCountdown(step.duration);
}

// Animate phase countdown
function animatePhaseCountdown(duration) {
    const startTime = Date.now();
    const endTime = startTime + (duration * 1000);

    function updateCountdown() {
        if (!state.isRunning) return;

        const now = Date.now();
        const remaining = Math.ceil((endTime - now) / 1000);

        if (remaining > 0) {
            // Show countdown in smaller text or keep phase text
            // The phase text stays, timer shows session time
        }

        if (now < endTime) {
            state.animationFrame = requestAnimationFrame(updateCountdown);
        }
    }

    updateCountdown();
}

// Start session timer
function startSessionTimer() {
    function tick() {
        if (!state.isRunning) return;

        state.timeRemaining--;
        updateTimerDisplay();

        if (state.timeRemaining <= 0) {
            completeSession();
        } else {
            setTimeout(tick, 1000);
        }
    }

    setTimeout(tick, 1000);
}

// Complete session
function completeSession() {
    stopSession();
    elements.breathText.textContent = 'Done!';
    playSoundCue(659.25, 0.5, 'sine'); // E5 - completion sound
    setTimeout(() => playSoundCue(783.99, 0.5, 'sine'), 200); // G5
    showSessionStats();
}

// Show session statistics
function showSessionStats() {
    const minutes = Math.floor((state.sessionDuration - state.timeRemaining) / 60);
    const breaths = Math.ceil(state.breathCount / 2); // Count complete inhale-exhale pairs

    elements.statDuration.textContent = minutes || 1;
    elements.statBreaths.textContent = breaths;
    elements.statCycles.textContent = state.cycleCount;
    elements.sessionStats.style.display = 'block';

    // Scroll to stats
    elements.sessionStats.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', init);
