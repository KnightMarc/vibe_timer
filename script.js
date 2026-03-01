/**
 * FocusTimer - Frontend Logic
 */

document.addEventListener('DOMContentLoaded', () => {
    // --- Theme Toggling Logic ---
    const themeToggleBtn = document.getElementById('theme-toggle');
    const darkIcon = document.getElementById('theme-toggle-dark-icon');
    const lightIcon = document.getElementById('theme-toggle-light-icon');
    const htmlElement = document.documentElement;

    // Check for saved user preference, if any, on load of the website
    if (localStorage.getItem('color-theme') === 'dark' || (!('color-theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        htmlElement.classList.add('dark');
        darkIcon.classList.add('hidden');
        lightIcon.classList.remove('hidden');
    } else {
        htmlElement.classList.remove('dark');
        lightIcon.classList.add('hidden');
        darkIcon.classList.remove('hidden');
    }

    themeToggleBtn.addEventListener('click', function () {
        // Toggle icons
        darkIcon.classList.toggle('hidden');
        lightIcon.classList.toggle('hidden');

        // If is set in localStorage
        if (localStorage.getItem('color-theme')) {
            if (localStorage.getItem('color-theme') === 'light') {
                htmlElement.classList.add('dark');
                localStorage.setItem('color-theme', 'dark');
            } else {
                htmlElement.classList.remove('dark');
                localStorage.setItem('color-theme', 'light');
            }
            // If NOT set via local storage previously
        } else {
            if (htmlElement.classList.contains('dark')) {
                htmlElement.classList.remove('dark');
                localStorage.setItem('color-theme', 'light');
            } else {
                htmlElement.classList.add('dark');
                localStorage.setItem('color-theme', 'dark');
            }
        }
    });

    // --- Timer Logic ---

    // 1. Constants & Configurations
    let MODES = {
        pomodoro: { time: 25 * 60, id: 'mode-pomodoro', color: 'text-primary' },
        shortBreak: { time: 5 * 60, id: 'mode-short', color: 'text-secondary' }, // Assuming secondary color for break
        longBreak: { time: 15 * 60, id: 'mode-long', color: 'text-blue-500' } // Arbitrary color for long break
    };

    // Audio Notification (Using a simple built-in bloop/ding sound from a public URL for prototype)
    const timerEndAudio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
    let isMuted = false;

    // Settings State
    let settings = {
        pomodoro: 25,
        shortBreak: 5,
        longBreak: 15,
        autoStart: false,
        autoSwitch: true
    };

    // State Variables
    let currentMode = 'pomodoro';
    let timeLeft = MODES[currentMode].time; // Time left in seconds
    let isRunning = false;
    let timerInterval = null;
    let endTime = null;
    let completedPomodoros = 0;

    // DOM Elements for Timer
    const timeDisplay = document.getElementById('time-display');
    const btnPlayPause = document.getElementById('btn-play-pause');
    const iconPlay = document.getElementById('icon-play');
    const iconPause = document.getElementById('icon-pause');
    const btnReset = document.getElementById('btn-reset');
    const btnSkip = document.getElementById('btn-skip');
    const progressRing = document.getElementById('progress-ring');
    const modeButtons = document.querySelectorAll('.mode-btn');

    // DOM Elements for Top Nav (Volume & Settings)
    const btnVolume = document.getElementById('btn-volume');
    const iconSoundOn = document.getElementById('icon-sound-on');
    const iconSoundOff = document.getElementById('icon-sound-off');
    const btnSettings = document.getElementById('btn-settings');
    const settingsModal = document.getElementById('settings-modal');
    const settingsContent = document.getElementById('settings-content');
    const btnSettingsClose = document.getElementById('btn-settings-close');
    const inputPomodoro = document.getElementById('setting-pomodoro');
    const inputShortBreak = document.getElementById('setting-short');
    const inputLongBreak = document.getElementById('setting-long');
    const inputAutoStart = document.getElementById('setting-autostart');
    const inputAutoSwitch = document.getElementById('setting-autoswitch');

    // DOM Elements for Modal
    const modal = document.getElementById('confirmation-modal');
    const modalContent = document.getElementById('modal-content');
    const modalTitle = document.getElementById('modal-title');
    const modalMessage = document.getElementById('modal-message');
    const btnModalConfirm = document.getElementById('modal-btn-confirm');
    const btnModalCancel = document.getElementById('modal-btn-cancel');

    // DOM Elements for Session Tracking & Task
    const sessionDots = document.querySelectorAll('.session-dot');
    const sessionCountText = document.getElementById('session-count-text');
    const taskInput = document.getElementById('task-input');

    // Action state for modal
    let pendingAction = null; // Can be 'reset' or 'skip'

    // Progress Ring settings
    const circleCircumference = 2 * Math.PI * 48; // r=48 from SVG
    progressRing.style.strokeDasharray = `${circleCircumference} ${circleCircumference}`;
    progressRing.style.strokeDashoffset = 0;


    // 2. Core Functions

    // Format seconds into MM:SS
    function formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    // Update the UI: Time text and Title
    function updateDisplay() {
        const formatted = formatTime(timeLeft);
        timeDisplay.textContent = formatted;

        let modeLabel = 'Pomodoro';
        if (currentMode === 'shortBreak') modeLabel = 'Short Break';
        else if (currentMode === 'longBreak') modeLabel = 'Long Break';

        document.title = `(${formatted}) ${modeLabel} - FocusTimer`;
        updateProgressRing();
    }

    // Calculate and update the circular progress bar
    function updateProgressRing() {
        const totalTime = MODES[currentMode].time;
        // Calculate offset: 0 means full, circumference means empty
        const fraction = timeLeft / totalTime;
        const offset = circleCircumference - (fraction * circleCircumference);
        progressRing.style.strokeDashoffset = offset;
    }

    // Update Session Dots
    function updateSessionDisplay() {
        let displayCount = completedPomodoros % 4;
        if (currentMode === 'longBreak' && displayCount === 0 && completedPomodoros > 0) {
            displayCount = 4;
        }

        sessionDots.forEach((dot, index) => {
            if (index < displayCount) {
                dot.classList.remove('bg-light-border', 'dark:bg-dark-border');
                dot.classList.add('bg-primary', 'shadow-[0_0_8px_rgba(99,102,241,0.5)]');
            } else {
                dot.classList.add('bg-light-border', 'dark:bg-dark-border');
                dot.classList.remove('bg-primary', 'shadow-[0_0_8px_rgba(99,102,241,0.5)]');
            }
        });
        sessionCountText.textContent = `${displayCount} / 4 Sessions`;
    }

    // Switch timer mode (Pomodoro, Short Break, Long Break)
    function switchMode(modeKey) {
        // Stop current timer
        pauseTimer();

        currentMode = modeKey;
        timeLeft = MODES[modeKey].time;

        // Update active styling on mode buttons
        modeButtons.forEach(btn => {
            if (btn.id === MODES[modeKey].id) {
                // Active styles
                btn.className = `mode-btn flex-1 py-2 px-4 rounded-full text-sm font-semibold bg-white dark:bg-dark-card shadow-sm text-primary transition-colors`;
            } else {
                // Inactive styles
                btn.className = `mode-btn flex-1 py-2 px-4 rounded-full text-sm font-medium text-light-textMuted dark:text-dark-textMuted hover:text-light-textId dark:hover:text-white transition-colors`;
            }
        });

        // Update colors based on mode (Optional polish, changing ring color)
        if (modeKey === 'pomodoro') {
            progressRing.className.baseVal = "text-primary transition-all duration-1000 ease-linear drop-shadow-[0_0_8px_rgba(99,102,241,0.5)]";
        } else if (modeKey === 'shortBreak') {
            progressRing.className.baseVal = "text-secondary transition-all duration-1000 ease-linear drop-shadow-[0_0_8px_rgba(236,72,153,0.5)]";
        } else {
            progressRing.className.baseVal = "text-blue-400 transition-all duration-1000 ease-linear drop-shadow-[0_0_8px_rgba(96,165,250,0.5)]";
        }

        updateDisplay();
        updateSessionDisplay();
    }

    // Start counting down
    function startTimer() {
        if (isRunning) return;
        isRunning = true;

        // Toggle icons
        iconPlay.classList.add('hidden');
        iconPause.classList.remove('hidden');

        endTime = Date.now() + (timeLeft * 1000);

        timerInterval = setInterval(() => {
            timeLeft = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
            updateDisplay();

            if (timeLeft <= 0) {
                timerComplete();
                clearInterval(timerInterval); // ensure interval is cleared here
            }
        }, 200); // Check more frequently (5x a sec) for better UI responsiveness
    }

    // Pause countdown
    function pauseTimer() {
        if (!isRunning) return;
        isRunning = false;
        clearInterval(timerInterval);

        if (endTime) {
            timeLeft = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
        }

        // Toggle icons
        iconPause.classList.add('hidden');
        iconPlay.classList.remove('hidden');
    }

    // Handle timer reaching 0
    function timerComplete() {
        pauseTimer();

        if (currentMode === 'pomodoro') {
            completedPomodoros++;
        }

        updateSessionDisplay();

        if (!isMuted) {
            timerEndAudio.play().catch(e => console.log('Audio play failed (maybe require user interaction first):', e));
        }

        if (window.Notification && Notification.permission === 'granted') {
            let modeLabel = 'Pomodoro';
            if (currentMode === 'shortBreak') modeLabel = 'Short Break';
            else if (currentMode === 'longBreak') modeLabel = 'Long Break';

            new Notification('FocusTimer', {
                body: `${modeLabel} session completed!`,
                icon: 'https://cdn-icons-png.flaticon.com/512/3854/3854581.png' // Sample tomato icon for notification
            });
        }

        if (settings.autoSwitch) {
            if (currentMode === 'pomodoro') {
                if (completedPomodoros > 0 && completedPomodoros % 4 === 0) {
                    switchMode('longBreak');
                } else {
                    switchMode('shortBreak');
                }
            } else {
                switchMode('pomodoro');
            }

            if (settings.autoStart) {
                setTimeout(() => startTimer(), 1000); // Small delay before auto start
            }
        }
    }

    // Reset current mode timer back to its full time (Actual Execution)
    function executeReset() {
        pauseTimer();
        timeLeft = MODES[currentMode].time;
        updateDisplay();
    }

    // Skip to next logical mode (Pomodoro -> Short Break -> Pomodoro) (Actual Execution)
    function executeSkip() {
        if (currentMode === 'pomodoro') {
            switchMode('shortBreak');
        } else {
            switchMode('pomodoro');
        }
    }

    // --- Modal Logic ---
    function showModal(action) {
        // Pause the timer while the modal is open if it's running
        const wasRunning = isRunning;
        if (wasRunning) {
            pauseTimer();
        }

        pendingAction = action;

        // Customize modal text based on action
        if (action === 'reset') {
            modalTitle.textContent = 'Reset Timer?';
            modalMessage.textContent = 'Are you sure you want to restart the current timer? Your progress will be lost.';
        } else if (action === 'skip') {
            modalTitle.textContent = 'Skip Timer?';
            modalMessage.textContent = 'Are you sure you want to end this phase early and skip to the next?';
        }

        // Show modal with animation classes
        modal.classList.remove('opacity-0', 'pointer-events-none');
        modalContent.classList.remove('translate-y-4');
        modalContent.classList.add('translate-y-0');

        // Store the previous running state so we can resume if cancelled (if desired, currently we just leave it paused on cancel)
        // For focus, it's safer to leave it paused if they were distracted enough to try and reset/skip.
    }

    function hideModal() {
        modal.classList.add('opacity-0', 'pointer-events-none');
        modalContent.classList.remove('translate-y-0');
        modalContent.classList.add('translate-y-4');
        pendingAction = null;
    }

    // Modal Events
    btnModalCancel.addEventListener('click', hideModal);

    btnModalConfirm.addEventListener('click', () => {
        if (pendingAction === 'reset') {
            executeReset();
        } else if (pendingAction === 'skip') {
            executeSkip();
        }
        hideModal();
    });

    // --- Settings Logic ---
    function loadSettings() {
        const savedSettings = localStorage.getItem('focusTimerSettings');
        if (savedSettings) {
            settings = { ...settings, ...JSON.parse(savedSettings) };
        }

        // Apply to inputs
        if (inputPomodoro) inputPomodoro.value = settings.pomodoro;
        if (inputShortBreak) inputShortBreak.value = settings.shortBreak;
        if (inputLongBreak) inputLongBreak.value = settings.longBreak;
        if (inputAutoStart) inputAutoStart.checked = settings.autoStart;
        if (inputAutoSwitch) inputAutoSwitch.checked = settings.autoSwitch;

        // Apply to MODES
        MODES.pomodoro.time = settings.pomodoro * 60;
        MODES.shortBreak.time = settings.shortBreak * 60;
        MODES.longBreak.time = settings.longBreak * 60;
    }

    function saveSettings() {
        settings.pomodoro = parseInt(inputPomodoro.value) || 25;
        settings.shortBreak = parseInt(inputShortBreak.value) || 5;
        settings.longBreak = parseInt(inputLongBreak.value) || 15;
        settings.autoStart = inputAutoStart.checked;
        settings.autoSwitch = inputAutoSwitch.checked;

        localStorage.setItem('focusTimerSettings', JSON.stringify(settings));
        loadSettings();

        // Reset current timer with new settings if not running
        if (!isRunning) {
            timeLeft = MODES[currentMode].time;
            updateDisplay();
        }

        hideSettingsModal();
    }

    function showSettingsModal() {
        const wasRunning = isRunning;
        if (wasRunning) pauseTimer();

        settingsModal.classList.remove('opacity-0', 'pointer-events-none');
        settingsContent.classList.remove('translate-y-4');
        settingsContent.classList.add('translate-y-0');
    }

    function hideSettingsModal() {
        settingsModal.classList.add('opacity-0', 'pointer-events-none');
        settingsContent.classList.remove('translate-y-0');
        settingsContent.classList.add('translate-y-4');
    }

    // 3. Event Listeners

    // Play/Pause button
    btnPlayPause.addEventListener('click', () => {
        // Request notification permission on first play interaction
        if (window.Notification && Notification.permission === 'default') {
            Notification.requestPermission();
        }

        if (isRunning) {
            pauseTimer();
        } else {
            startTimer();
        }
    });

    // Reset button
    btnReset.addEventListener('click', () => {
        // Only show warning if some time has actually passed
        if (timeLeft < MODES[currentMode].time) {
            showModal('reset');
        }
    });

    // Skip button
    btnSkip.addEventListener('click', () => {
        showModal('skip');
    });

    // Mode selection buttons
    document.getElementById('mode-pomodoro').addEventListener('click', () => switchMode('pomodoro'));
    document.getElementById('mode-short').addEventListener('click', () => switchMode('shortBreak'));
    document.getElementById('mode-long').addEventListener('click', () => switchMode('longBreak'));

    // Volume Toggle
    btnVolume.addEventListener('click', () => {
        isMuted = !isMuted;
        if (isMuted) {
            iconSoundOn.classList.add('hidden');
            iconSoundOff.classList.remove('hidden');
        } else {
            iconSoundOff.classList.add('hidden');
            iconSoundOn.classList.remove('hidden');
            timerEndAudio.currentTime = 0;
            timerEndAudio.play().catch(() => { });
        }
    });

    // Settings
    btnSettings.addEventListener('click', showSettingsModal);
    btnSettingsClose.addEventListener('click', saveSettings);

    // Task Input Persistence
    if (taskInput) {
        taskInput.addEventListener('input', () => {
            localStorage.setItem('focusTimerTask', taskInput.value);
        });
    }

    // Initialize display on load
    loadSettings();
    updateDisplay();
    updateSessionDisplay();

    if (taskInput) {
        const savedTask = localStorage.getItem('focusTimerTask');
        if (savedTask) taskInput.value = savedTask;
    }
});
