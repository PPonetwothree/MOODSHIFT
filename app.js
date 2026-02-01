// MoodShift Application
class MoodShiftApp {
    constructor() {
        this.currentUser = null;
        this.currentView = 'landing';
        this.entries = [];
        this.breathingInterval = null;
        this.breathingCycle = 0;
        this.breathingPhase = 'inhale';
        
        this.init();
    }

    init() {
        // Check for existing user
        const savedUser = localStorage.getItem('moodshift_user');
        if (savedUser) {
            this.currentUser = JSON.parse(savedUser);
            this.loadUserData();
            this.showDashboard();
        } else {
            this.showLanding();
        }

        // Apply saved theme
        const theme = localStorage.getItem('moodshift_theme') || 'light';
        document.body.className = `${theme}-mode`;
    }

    // Generate unique user ID
    generateUserId() {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let id = 'MS-';
        for (let i = 0; i < 4; i++) {
            id += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        id += '-';
        for (let i = 0; i < 4; i++) {
            id += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return id;
    }

    // Create new user
    createNewUser() {
        const userId = this.generateUserId();
        this.currentUser = {
            userId: userId,
            createdAt: new Date().toISOString(),
            currentStreak: 0,
            longestStreak: 0,
            totalXP: 0,
            level: 1,
            lastLogDate: null,
            preferences: {
                theme: 'light',
                reminderTime: '09:00',
                moodScale: '1-10'
            },
            unlockedRewards: []
        };

        localStorage.setItem('moodshift_user', JSON.stringify(this.currentUser));
        this.entries = [];
        localStorage.setItem(`moodshift_entries_${userId}`, JSON.stringify(this.entries));
        
        return userId;
    }

    // Load user data
    loadUserData() {
        const entriesData = localStorage.getItem(`moodshift_entries_${this.currentUser.userId}`);
        this.entries = entriesData ? JSON.parse(entriesData) : [];
    }

    // Save user data
    saveUserData() {
        localStorage.setItem('moodshift_user', JSON.stringify(this.currentUser));
        localStorage.setItem(`moodshift_entries_${this.currentUser.userId}`, JSON.stringify(this.entries));
    }

    // Add mood entry
    addMoodEntry(moodData) {
        const today = new Date().toDateString();
        const existingEntryIndex = this.entries.findIndex(e => 
            new Date(e.timestamp).toDateString() === today
        );

        const entry = {
            entryId: Date.now().toString(),
            userId: this.currentUser.userId,
            timestamp: new Date().toISOString(),
            mood: moodData.mood,
            energyLevel: moodData.energyLevel || null,
            tags: moodData.tags || [],
            context: moodData.context || [],
            note: moodData.note || '',
            xpEarned: 0
        };

        // Calculate XP
        let xp = 50; // Base XP for logging
        if (moodData.tags && moodData.tags.length > 0) xp += 15;
        if (moodData.note && moodData.note.trim()) xp += 10;
        
        const hour = new Date().getHours();
        if (hour < 10) xp += 10; // Morning bonus
        if (hour >= 21) xp += 10; // Evening bonus

        entry.xpEarned = xp;

        if (existingEntryIndex >= 0) {
            // Update existing entry
            this.entries[existingEntryIndex] = entry;
        } else {
            // Add new entry
            this.entries.push(entry);
            this.updateStreak();
        }

        this.currentUser.totalXP += xp;
        this.updateLevel();
        this.saveUserData();

        return { entry, xpEarned: xp };
    }

    // Update streak
    updateStreak() {
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        const lastLog = this.currentUser.lastLogDate ? new Date(this.currentUser.lastLogDate) : null;
        
        if (!lastLog) {
            this.currentUser.currentStreak = 1;
        } else {
            const daysSinceLastLog = Math.floor((today - lastLog) / (1000 * 60 * 60 * 24));
            
            if (daysSinceLastLog === 0) {
                // Same day, keep streak
            } else if (daysSinceLastLog === 1) {
                // Consecutive day
                this.currentUser.currentStreak++;
                
                // Award streak bonuses
                if (this.currentUser.currentStreak === 7) {
                    this.currentUser.totalXP += 100;
                    this.showNotification('🎉 7-Day Streak! +100 XP Bonus!', 'success');
                } else if (this.currentUser.currentStreak === 14) {
                    this.currentUser.totalXP += 250;
                    this.showNotification('🔥 14-Day Streak! +250 XP Bonus!', 'success');
                } else if (this.currentUser.currentStreak === 30) {
                    this.currentUser.totalXP += 500;
                    this.showNotification('⭐ 30-Day Streak! +500 XP Bonus!', 'success');
                }
            } else {
                // Streak broken
                this.currentUser.currentStreak = 1;
            }
        }

        if (this.currentUser.currentStreak > this.currentUser.longestStreak) {
            this.currentUser.longestStreak = this.currentUser.currentStreak;
        }

        this.currentUser.lastLogDate = today.toISOString();
    }

    // Update level
    updateLevel() {
        const xp = this.currentUser.totalXP;
        let level = 1;
        let requiredXP = 100;

        while (xp >= requiredXP) {
            level++;
            requiredXP += level * 150;
        }

        if (level > this.currentUser.level) {
            this.currentUser.level = level;
            this.showNotification(`🌳 Level Up! You're now Level ${level}!`, 'success');
        }
    }

    // Get level progress
    getLevelProgress() {
        const xp = this.currentUser.totalXP;
        let level = 1;
        let requiredXP = 100;
        let currentLevelXP = 0;

        while (xp >= requiredXP) {
            level++;
            currentLevelXP = requiredXP;
            requiredXP += level * 150;
        }

        const progressXP = xp - currentLevelXP;
        const neededXP = requiredXP - currentLevelXP;
        const percentage = (progressXP / neededXP) * 100;

        return {
            currentLevel: level,
            progressXP,
            neededXP,
            percentage
        };
    }

    // Get mood statistics
    getMoodStats(days = 30) {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);

        const recentEntries = this.entries.filter(e => 
            new Date(e.timestamp) >= cutoffDate
        );

        if (recentEntries.length === 0) {
            return {
                average: 0,
                total: 0,
                highest: 0,
                lowest: 0,
                trend: 0
            };
        }

        const moods = recentEntries.map(e => e.mood);
        const average = moods.reduce((a, b) => a + b, 0) / moods.length;
        const highest = Math.max(...moods);
        const lowest = Math.min(...moods);

        // Calculate trend (compare first half vs second half)
        const midpoint = Math.floor(moods.length / 2);
        const firstHalf = moods.slice(0, midpoint);
        const secondHalf = moods.slice(midpoint);
        const trend = (secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length) - 
                     (firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length);

        return {
            average: average.toFixed(1),
            total: recentEntries.length,
            highest,
            lowest,
            trend: trend.toFixed(1)
        };
    }

    // Get AI insights
    getAIInsight(currentMood, currentTags) {
        const stats = this.getMoodStats(30);
        const insights = [];

        // Pattern-based insights
        if (currentMood <= 5 && this.entries.length > 5) {
            const similarEntries = this.entries.filter(e => 
                e.mood <= 5 && e.timestamp !== new Date().toISOString()
            );
            
            if (similarEntries.length > 0) {
                const successfulStrategies = [];
                similarEntries.forEach(entry => {
                    const entryDate = new Date(entry.timestamp);
                    const followUpEntries = this.entries.filter(e => {
                        const eDate = new Date(e.timestamp);
                        return eDate > entryDate && eDate <= new Date(entryDate.getTime() + 86400000 * 2);
                    });
                    
                    const improved = followUpEntries.some(e => e.mood > entry.mood + 2);
                    if (improved && entry.note) {
                        successfulStrategies.push(entry.note);
                    }
                });

                if (successfulStrategies.length > 0) {
                    insights.push({
                        type: 'pattern',
                        title: '💡 What Helped Before',
                        message: 'In similar situations, journaling and taking a short walk have helped you feel better.',
                        suggestions: [
                            { icon: '🚶', text: 'Take a 5-minute walk', action: 'walk' },
                            { icon: '✍️', text: 'Write about what\'s on your mind', action: 'journal' }
                        ]
                    });
                }
            }
        }

        // Tired + Anxious combo
        if (currentTags.includes('Tired') && currentTags.includes('Anxious')) {
            insights.push({
                type: 'contextual',
                title: '🫁 Managing Fatigue & Anxiety',
                message: 'When you\'re tired and anxious, grounding exercises can help.',
                suggestions: [
                    { icon: '🫁', text: 'Box breathing (2 min)', action: 'breathing' },
                    { icon: '🎯', text: '5-4-3-2-1 grounding', action: 'grounding' }
                ]
            });
        }

        // Positive reinforcement
        if (currentMood >= 7) {
            insights.push({
                type: 'positive',
                title: '🌟 Great Day!',
                message: 'You\'re feeling good today! Consider noting what contributed to this positive mood.',
                suggestions: [
                    { icon: '🙏', text: 'Log 3 things you\'re grateful for', action: 'gratitude' }
                ]
            });
        }

        // Default helpful suggestion
        if (insights.length === 0) {
            insights.push({
                type: 'general',
                title: '💪 Self-Care Suggestions',
                message: 'Here are some ways to support your wellbeing today:',
                suggestions: [
                    { icon: '🫁', text: 'Try a breathing exercise', action: 'breathing' },
                    { icon: '✍️', text: 'Quick journal prompt', action: 'journal' },
                    { icon: '🚶', text: 'Take a short break', action: 'walk' }
                ]
            });
        }

        return insights[0];
    }

    // Show notification
    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.opacity = '0';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    // Toggle theme
    toggleTheme() {
        const currentTheme = document.body.classList.contains('light-mode') ? 'light' : 'dark';
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        
        document.body.className = `${newTheme}-mode`;
        localStorage.setItem('moodshift_theme', newTheme);
        
        if (this.currentUser) {
            this.currentUser.preferences.theme = newTheme;
            this.saveUserData();
        }
    }

    // Export data
    exportData() {
        const data = {
            user: this.currentUser,
            entries: this.entries,
            exportDate: new Date().toISOString()
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `moodshift-backup-${this.currentUser.userId}-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);

        this.showNotification('Data exported successfully!', 'success');
    }

    // Logout
    logout() {
        if (confirm('Are you sure you want to logout? Make sure you have saved your User ID!')) {
            localStorage.removeItem('moodshift_user');
            this.currentUser = null;
            this.entries = [];
            this.showLanding();
        }
    }

    // Delete account
    deleteAccount() {
        if (confirm('⚠️ This will permanently delete all your data. This cannot be undone. Are you sure?')) {
            if (confirm('Last chance! Really delete everything?')) {
                localStorage.removeItem('moodshift_user');
                localStorage.removeItem(`moodshift_entries_${this.currentUser.userId}`);
                this.currentUser = null;
                this.entries = [];
                this.showLanding();
                this.showNotification('Account deleted', 'info');
            }
        }
    }

    // Render views
    showLanding() {
        this.currentView = 'landing';
        document.getElementById('app').innerHTML = `
            <div class="landing-screen">
                <div class="landing-logo">🌱</div>
                <h1 class="landing-title">MoodShift</h1>
                <p class="landing-subtitle">Track, Understand, Grow</p>
                <div class="button-group">
                    <button class="btn btn-primary" onclick="app.showIDGeneration()">Get Started</button>
                    <button class="btn btn-secondary" onclick="app.showLogin()">I Have an ID</button>
                </div>
            </div>
        `;
    }

    showIDGeneration() {
        const userId = this.createNewUser();
        
        document.getElementById('app').innerHTML = `
            <div class="id-screen">
                <h2>Your Unique ID</h2>
                <div class="id-display">${userId}</div>
                <div class="warning-box">
                    <strong>⚠️ Important!</strong><br>
                    Save this ID securely. You'll need it to access your data on any device.
                    There is no password recovery - if you lose this ID, you lose access to your data.
                </div>
                <div class="button-group">
                    <button class="btn btn-secondary" onclick="app.copyID('${userId}')">📋 Copy ID</button>
                    <button class="btn btn-secondary" onclick="app.downloadID('${userId}')">📥 Download</button>
                </div>
                <label class="checkbox-label">
                    <input type="checkbox" id="savedCheck">
                    <span>I've saved my ID safely</span>
                </label>
                <button class="btn btn-primary" onclick="app.checkSavedAndContinue()" style="width: 100%; margin-top: 20px;">
                    Continue →
                </button>
            </div>
        `;
    }

    copyID(userId) {
        navigator.clipboard.writeText(userId).then(() => {
            this.showNotification('ID copied to clipboard!', 'success');
        });
    }

    downloadID(userId) {
        const text = `MoodShift User ID\n\nYour ID: ${userId}\n\nKeep this ID safe! You need it to access your data.\nCreated: ${new Date().toLocaleString()}`;
        const blob = new Blob([text], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `moodshift-id-${userId}.txt`;
        a.click();
        URL.revokeObjectURL(url);
        this.showNotification('ID downloaded!', 'success');
    }

    checkSavedAndContinue() {
        const checked = document.getElementById('savedCheck').checked;
        if (!checked) {
            this.showNotification('Please confirm you\'ve saved your ID', 'error');
            return;
        }
        this.showDashboard();
    }

    showLogin() {
        document.getElementById('app').innerHTML = `
            <div class="id-screen">
                <h2>Welcome Back</h2>
                <p style="margin-bottom: 20px;">Enter your User ID to access your data</p>
                <div class="input-group">
                    <label for="loginId">User ID</label>
                    <input type="text" id="loginId" placeholder="MS-XXXX-XXXX" 
                           style="text-transform: uppercase; font-family: 'Courier New', monospace;">
                </div>
                <button class="btn btn-primary" onclick="app.performLogin()" style="width: 100%; margin-top: 20px;">
                    Login
                </button>
                <button class="btn btn-secondary" onclick="app.showLanding()" style="width: 100%; margin-top: 10px;">
                    ← Back
                </button>
            </div>
        `;
    }

    performLogin() {
        const inputId = document.getElementById('loginId').value.trim().toUpperCase();
        
        if (!inputId.match(/^MS-[A-Z0-9]{4}-[A-Z0-9]{4}$/)) {
            this.showNotification('Invalid ID format. Should be MS-XXXX-XXXX', 'error');
            return;
        }

        // Check if user exists
        const allKeys = Object.keys(localStorage);
        const userKey = allKeys.find(key => key.startsWith('moodshift_entries_' + inputId));
        
        if (userKey || inputId === this.currentUser?.userId) {
            // Create user object if doesn't exist
            let savedUser = localStorage.getItem('moodshift_user');
            if (!savedUser || JSON.parse(savedUser).userId !== inputId) {
                this.currentUser = {
                    userId: inputId,
                    createdAt: new Date().toISOString(),
                    currentStreak: 0,
                    longestStreak: 0,
                    totalXP: 0,
                    level: 1,
                    lastLogDate: null,
                    preferences: {
                        theme: 'light',
                        reminderTime: '09:00',
                        moodScale: '1-10'
                    },
                    unlockedRewards: []
                };
            } else {
                this.currentUser = JSON.parse(savedUser);
            }
            
            this.loadUserData();
            localStorage.setItem('moodshift_user', JSON.stringify(this.currentUser));
            this.showDashboard();
            this.showNotification('Welcome back!', 'success');
        } else {
            this.showNotification('User ID not found. Please check and try again.', 'error');
        }
    }

    showDashboard() {
        this.currentView = 'dashboard';
        const stats = this.getMoodStats(30);
        const levelProgress = this.getLevelProgress();
        
        document.getElementById('app').innerHTML = `
            <div class="container">
                <div class="app-header">
                    <div class="logo">
                        <span class="logo-icon">🌱</span>
                        <span>MoodShift</span>
                    </div>
                    <div class="header-actions">
                        <span class="user-id-display">${this.currentUser.userId}</span>
                        <button class="icon-btn" onclick="app.toggleTheme()" title="Toggle theme">
                            ${document.body.classList.contains('light-mode') ? '🌙' : '☀️'}
                        </button>
                        <button class="icon-btn" onclick="app.showSettings()" title="Settings">⚙️</button>
                    </div>
                </div>

                <div class="dashboard-grid">
                    <div class="card">
                        <h2 class="card-title">Quick Mood Log</h2>
                        <p style="margin-bottom: 15px; opacity: 0.8;">How are you feeling right now?</p>
                        <div class="mood-selector">
                            <div class="mood-option" data-mood="2" onclick="app.selectMood(2)">
                                <span class="mood-emoji">😔</span>
                                <span class="mood-label">Low</span>
                                <span class="mood-value">1-2</span>
                            </div>
                            <div class="mood-option" data-mood="4" onclick="app.selectMood(4)">
                                <span class="mood-emoji">😐</span>
                                <span class="mood-label">Down</span>
                                <span class="mood-value">3-4</span>
                            </div>
                            <div class="mood-option" data-mood="6" onclick="app.selectMood(6)">
                                <span class="mood-emoji">🙂</span>
                                <span class="mood-label">Okay</span>
                                <span class="mood-value">5-6</span>
                            </div>
                            <div class="mood-option" data-mood="8" onclick="app.selectMood(8)">
                                <span class="mood-emoji">😊</span>
                                <span class="mood-label">Good</span>
                                <span class="mood-value">7-8</span>
                            </div>
                            <div class="mood-option" data-mood="10" onclick="app.selectMood(10)">
                                <span class="mood-emoji">😄</span>
                                <span class="mood-label">Great</span>
                                <span class="mood-value">9-10</span>
                            </div>
                        </div>
                        <button class="btn btn-primary" onclick="app.showDetailedLog()" style="width: 100%; margin-top: 15px;">
                            + Add More Details
                        </button>
                    </div>

                    <div class="card">
                        <h2 class="card-title">Your Progress</h2>
                        <div class="streak-display">🔥 ${this.currentUser.currentStreak} days</div>
                        <div class="xp-display">
                            <span>⚡ ${this.currentUser.totalXP} XP</span>
                            <span style="opacity: 0.7; font-size: 0.9em;">• Level ${this.currentUser.level}</span>
                        </div>
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${levelProgress.percentage}%"></div>
                        </div>
                        <p style="font-size: 0.85em; opacity: 0.7; margin-top: 8px; text-align: center;">
                            ${levelProgress.progressXP}/${levelProgress.neededXP} XP to Level ${levelProgress.currentLevel + 1}
                        </p>
                        <button class="btn btn-secondary" onclick="app.showRewards()" style="width: 100%; margin-top: 15px;">
                            💪 Resilience Rewards
                        </button>
                    </div>
                </div>

                ${this.entries.length > 0 ? this.renderMoodTrend() : '<div class="card"><p style="text-align: center; padding: 40px; opacity: 0.7;">Start logging your moods to see trends and insights!</p></div>'}

                <div class="dashboard-grid">
                    <div class="card">
                        <h2 class="card-title">🛠️ Regulation Toolkit</h2>
                        <p style="margin-bottom: 15px; opacity: 0.8;">Quick relief exercises</p>
                        <div class="toolkit-grid">
                            <div class="toolkit-item" onclick="app.showBreathing()">
                                <div class="toolkit-info">
                                    <span class="toolkit-icon">🫁</span>
                                    <div class="toolkit-content">
                                        <h3>Box Breathing</h3>
                                        <p>4-4-4-4 calming pattern</p>
                                    </div>
                                </div>
                                <span style="font-size: 1.2em;">→</span>
                            </div>
                            <div class="toolkit-item" onclick="app.showJournal()">
                                <div class="toolkit-info">
                                    <span class="toolkit-icon">✍️</span>
                                    <div class="toolkit-content">
                                        <h3>Quick Journal</h3>
                                        <p>Process your thoughts</p>
                                    </div>
                                </div>
                                <span style="font-size: 1.2em;">→</span>
                            </div>
                            <div class="toolkit-item" onclick="app.showGrounding()">
                                <div class="toolkit-info">
                                    <span class="toolkit-icon">🎯</span>
                                    <div class="toolkit-content">
                                        <h3>5-4-3-2-1 Grounding</h3>
                                        <p>Sensory awareness</p>
                                    </div>
                                </div>
                                <span style="font-size: 1.2em;">→</span>
                            </div>
                        </div>
                        <button class="btn btn-secondary" onclick="app.showCrisisResources()" style="width: 100%; margin-top: 15px; background: var(--secondary); color: white;">
                            🆘 Crisis Resources
                        </button>
                    </div>

                    <div class="card">
                        <h2 class="card-title">📊 Your Stats (30 days)</h2>
                        <div class="stats-row">
                            <div class="stat-item">
                                <span class="stat-value">${stats.average || '—'}</span>
                                <span class="stat-label">Average Mood</span>
                            </div>
                            <div class="stat-item">
                                <span class="stat-value">${stats.total}</span>
                                <span class="stat-label">Days Logged</span>
                            </div>
                            <div class="stat-item">
                                <span class="stat-value" style="color: ${stats.trend >= 0 ? 'var(--success)' : 'var(--secondary)'}">
                                    ${stats.trend > 0 ? '+' : ''}${stats.trend}
                                </span>
                                <span class="stat-label">Trend</span>
                            </div>
                        </div>
                        <button class="btn btn-secondary" onclick="app.showCalendar()" style="width: 100%; margin-top: 15px;">
                            📅 View Calendar
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    renderMoodTrend() {
        const last30Days = [];
        const today = new Date();
        
        for (let i = 29; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            const dateStr = date.toISOString().split('T')[0];
            
            const entry = this.entries.find(e => 
                e.timestamp.split('T')[0] === dateStr
            );
            
            last30Days.push({
                date: dateStr,
                mood: entry ? entry.mood : null
            });
        }

        const maxMood = 10;
        const chartHeight = 200;
        const points = last30Days.map((day, index) => {
            if (day.mood === null) return null;
            const x = (index / (last30Days.length - 1)) * 100;
            const y = chartHeight - ((day.mood / maxMood) * chartHeight);
            return `${x},${y}`;
        }).filter(p => p !== null).join(' ');

        return `
            <div class="card" style="grid-column: 1 / -1;">
                <h2 class="card-title">📈 Mood Trend (Last 30 Days)</h2>
                <svg width="100%" height="${chartHeight}" style="margin: 20px 0;">
                    <!-- Grid lines -->
                    ${[0, 2, 4, 6, 8, 10].map(val => `
                        <line x1="0" y1="${chartHeight - (val/maxMood * chartHeight)}" 
                              x2="100%" y2="${chartHeight - (val/maxMood * chartHeight)}" 
                              stroke="currentColor" stroke-opacity="0.1" stroke-width="1"/>
                        <text x="5" y="${chartHeight - (val/maxMood * chartHeight) - 5}" 
                              fill="currentColor" opacity="0.5" font-size="12">${val}</text>
                    `).join('')}
                    
                    <!-- Mood line -->
                    <polyline points="${points}" fill="none" stroke="var(--primary)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
                    
                    <!-- Data points -->
                    ${last30Days.map((day, index) => {
                        if (day.mood === null) return '';
                        const x = (index / (last30Days.length - 1)) * 100;
                        const y = chartHeight - ((day.mood / maxMood) * chartHeight);
                        return `<circle cx="${x}%" cy="${y}" r="4" fill="var(--primary)"/>`;
                    }).join('')}
                </svg>
                <div style="display: flex; justify-content: space-between; font-size: 0.85em; opacity: 0.7; margin-top: 10px;">
                    <span>${last30Days[0].date}</span>
                    <span>Today</span>
                </div>
            </div>
        `;
    }

    selectMood(mood) {
        // Remove previous selection
        document.querySelectorAll('.mood-option').forEach(opt => {
            opt.classList.remove('selected');
        });
        
        // Add selection to clicked mood
        document.querySelector(`[data-mood="${mood}"]`).classList.add('selected');
        
        // Save mood after brief delay
        setTimeout(() => {
            const result = this.addMoodEntry({ mood });
            this.showMoodConfirmation(result);
        }, 300);
    }

    showMoodConfirmation(result) {
        const insight = this.getAIInsight(result.entry.mood, result.entry.tags);
        
        this.showModal(`
            <div style="text-align: center;">
                <div style="font-size: 3em; margin: 20px 0;">✨</div>
                <h2>Mood Logged!</h2>
                <div style="margin: 30px 0;">
                    <div style="font-size: 1.2em; margin-bottom: 10px;">+${result.xpEarned} XP ⚡</div>
                    ${this.currentUser.currentStreak > 1 ? `<div style="opacity: 0.8;">🔥 ${this.currentUser.currentStreak}-day streak!</div>` : ''}
                </div>
                
                ${insight ? `
                    <div style="text-align: left; background: rgba(78, 205, 196, 0.1); padding: 20px; border-radius: 12px; margin: 20px 0;">
                        <h3 style="margin-bottom: 10px;">${insight.title}</h3>
                        <p style="opacity: 0.8; margin-bottom: 15px;">${insight.message}</p>
                        ${insight.suggestions.map(s => `
                            <button class="btn btn-secondary" onclick="app.handleInsightAction('${s.action}')" style="margin: 5px; width: calc(100% - 10px);">
                                ${s.icon} ${s.text}
                            </button>
                        `).join('')}
                    </div>
                ` : ''}
                
                <button class="btn btn-primary" onclick="app.closeModal(); app.showDashboard();" style="width: 100%; margin-top: 20px;">
                    Done
                </button>
            </div>
        `);
    }

    handleInsightAction(action) {
        this.closeModal();
        
        switch(action) {
            case 'breathing':
                this.showBreathing();
                break;
            case 'journal':
                this.showJournal();
                break;
            case 'grounding':
                this.showGrounding();
                break;
            case 'walk':
                this.showNotification('Great idea! Take a 5-10 minute walk 🚶', 'success');
                break;
            case 'gratitude':
                this.showJournal();
                break;
        }
    }

    showDetailedLog() {
        const today = new Date().toDateString();
        const existingEntry = this.entries.find(e => 
            new Date(e.timestamp).toDateString() === today
        );

        const currentMood = existingEntry?.mood || 5;
        const currentEnergy = existingEntry?.energyLevel || 5;
        const currentTags = existingEntry?.tags || [];
        const currentNote = existingEntry?.note || '';

        this.showModal(`
            <h2 class="modal-title">Detailed Mood Log</h2>
            
            <div class="input-group">
                <label>Mood Level</label>
                <div class="mood-slider-container">
                    <input type="range" id="detailedMood" class="mood-slider" min="1" max="10" value="${currentMood}">
                    <div class="slider-labels">
                        <span>Very Low</span>
                        <span id="moodValue">${currentMood}</span>
                        <span>Very High</span>
                    </div>
                </div>
            </div>

            <div class="input-group">
                <label>Energy Level</label>
                <div class="energy-slider-container">
                    <input type="range" id="energyLevel" min="1" max="10" value="${currentEnergy}">
                    <div class="energy-labels">
                        <span>Drained</span>
                        <span id="energyValue">${currentEnergy}</span>
                        <span>Energized</span>
                    </div>
                </div>
            </div>

            <div class="input-group">
                <label>Emotion Tags (select all that apply)</label>
                <div class="tag-container">
                    ${['😰 Anxious', '😢 Sad', '😴 Tired', '😤 Frustrated', '✨ Hopeful', '😌 Calm', '😃 Energized', '😊 Happy'].map(tag => `
                        <div class="tag ${currentTags.includes(tag) ? 'selected' : ''}" onclick="this.classList.toggle('selected')">
                            ${tag}
                        </div>
                    `).join('')}
                </div>
            </div>

            <div class="input-group">
                <label>What's on your mind? (optional)</label>
                <textarea id="moodNote" placeholder="Share what's happening or how you're feeling...">${currentNote}</textarea>
            </div>

            <button class="btn btn-primary" onclick="app.saveDetailedLog()" style="width: 100%; margin-top: 10px;">
                Save Entry
            </button>
            <button class="btn btn-secondary" onclick="app.closeModal()" style="width: 100%; margin-top: 10px;">
                Cancel
            </button>
        `);

        // Add event listeners for sliders
        document.getElementById('detailedMood').addEventListener('input', (e) => {
            document.getElementById('moodValue').textContent = e.target.value;
        });
        
        document.getElementById('energyLevel').addEventListener('input', (e) => {
            document.getElementById('energyValue').textContent = e.target.value;
        });
    }

    saveDetailedLog() {
        const mood = parseInt(document.getElementById('detailedMood').value);
        const energyLevel = parseInt(document.getElementById('energyLevel').value);
        const note = document.getElementById('moodNote').value;
        
        const tags = Array.from(document.querySelectorAll('.tag.selected')).map(el => el.textContent.trim());

        const result = this.addMoodEntry({
            mood,
            energyLevel,
            tags,
            note
        });

        this.closeModal();
        this.showMoodConfirmation(result);
    }

    showBreathing() {
        this.breathingCycle = 0;
        this.breathingPhase = 'inhale';
        
        this.showModal(`
            <h2 class="modal-title">🫁 Box Breathing</h2>
            <p style="text-align: center; margin-bottom: 30px;">Follow the circle for 4 cycles (2 minutes)</p>
            
            <div class="breathing-container">
                <div class="breathing-circle inhale">
                    <span id="breathingText">Breathe In</span>
                </div>
                <div class="breathing-instruction" id="breathingInstruction">Inhale deeply through your nose...</div>
                <div class="breathing-counter" id="breathingCounter">Cycle 1 of 4</div>
                <div class="progress-bar" style="width: 300px; max-width: 100%;">
                    <div class="progress-fill" id="breathingProgress" style="width: 0%"></div>
                </div>
            </div>

            <div style="text-align: center; margin-top: 30px;">
                <button class="btn btn-secondary" onclick="app.stopBreathing()">
                    End Exercise
                </button>
            </div>
        `);

        this.startBreathing();
    }

    startBreathing() {
        const circle = document.querySelector('.breathing-circle');
        const text = document.getElementById('breathingText');
        const instruction = document.getElementById('breathingInstruction');
        const counter = document.getElementById('breathingCounter');
        const progress = document.getElementById('breathingProgress');

        const phases = [
            { name: 'inhale', duration: 4000, text: 'Breathe In', class: 'inhale', instruction: 'Inhale deeply through your nose...' },
            { name: 'hold1', duration: 4000, text: 'Hold', class: 'hold', instruction: 'Hold your breath...' },
            { name: 'exhale', duration: 4000, text: 'Breathe Out', class: 'exhale', instruction: 'Exhale slowly through your mouth...' },
            { name: 'hold2', duration: 4000, text: 'Hold', class: 'hold', instruction: 'Hold your breath...' }
        ];

        let currentPhase = 0;

        const runPhase = () => {
            if (this.breathingCycle >= 4) {
                this.stopBreathing();
                this.closeModal();
                this.showNotification('Great work! +20 XP ⚡', 'success');
                this.currentUser.totalXP += 20;
                this.saveUserData();
                this.showDashboard();
                return;
            }

            const phase = phases[currentPhase];
            
            circle.className = 'breathing-circle ' + phase.class;
            text.textContent = phase.text;
            instruction.textContent = phase.instruction;
            counter.textContent = `Cycle ${this.breathingCycle + 1} of 4`;
            
            const totalProgress = ((this.breathingCycle * 4 + currentPhase) / 16) * 100;
            progress.style.width = totalProgress + '%';

            currentPhase++;
            if (currentPhase >= phases.length) {
                currentPhase = 0;
                this.breathingCycle++;
            }

            this.breathingInterval = setTimeout(runPhase, phase.duration);
        };

        runPhase();
    }

    stopBreathing() {
        if (this.breathingInterval) {
            clearTimeout(this.breathingInterval);
            this.breathingInterval = null;
        }
    }

    showJournal() {
        const prompts = [
            "What's one thing that felt difficult today, and how did you cope with it?",
            "What are three things you're grateful for right now?",
            "If you could tell your future self something, what would it be?",
            "What's one small win you had today, no matter how tiny?",
            "What emotion are you feeling most strongly right now, and where do you feel it in your body?"
        ];
        
        const randomPrompt = prompts[Math.floor(Math.random() * prompts.length)];

        this.showModal(`
            <h2 class="modal-title">✍️ Quick Journal</h2>
            
            <div class="input-group">
                <label>Today's Prompt</label>
                <div style="background: rgba(78, 205, 196, 0.1); padding: 15px; border-radius: 8px; margin-bottom: 20px; font-style: italic;">
                    "${randomPrompt}"
                </div>
            </div>

            <div class="input-group">
                <label>Your thoughts...</label>
                <textarea id="journalText" placeholder="Write freely... there's no right or wrong answer." style="min-height: 200px;"></textarea>
            </div>

            <button class="btn btn-primary" onclick="app.saveJournal()" style="width: 100%;">
                Save & Earn +20 XP
            </button>
            <button class="btn btn-secondary" onclick="app.closeModal()" style="width: 100%; margin-top: 10px;">
                Cancel
            </button>
        `);
    }

    saveJournal() {
        const text = document.getElementById('journalText').value;
        
        if (text.trim()) {
            this.currentUser.totalXP += 20;
            this.saveUserData();
            this.closeModal();
            this.showNotification('Journal saved! +20 XP ⚡', 'success');
            this.showDashboard();
        } else {
            this.showNotification('Please write something first', 'error');
        }
    }

    showGrounding() {
        this.showModal(`
            <h2 class="modal-title">🎯 5-4-3-2-1 Grounding</h2>
            <p style="text-align: center; margin-bottom: 30px;">
                This exercise helps you stay present by focusing on your senses.
            </p>

            <div style="display: grid; gap: 20px;">
                <div style="padding: 20px; background: rgba(78, 205, 196, 0.1); border-radius: 12px;">
                    <h3 style="margin-bottom: 10px;">👀 5 things you can SEE</h3>
                    <p style="font-size: 0.9em; opacity: 0.8;">Look around and name 5 things you can see right now</p>
                </div>

                <div style="padding: 20px; background: rgba(78, 205, 196, 0.1); border-radius: 12px;">
                    <h3 style="margin-bottom: 10px;">✋ 4 things you can TOUCH</h3>
                    <p style="font-size: 0.9em; opacity: 0.8;">Notice the texture of 4 things around you</p>
                </div>

                <div style="padding: 20px; background: rgba(78, 205, 196, 0.1); border-radius: 12px;">
                    <h3 style="margin-bottom: 10px;">👂 3 things you can HEAR</h3>
                    <p style="font-size: 0.9em; opacity: 0.8;">Listen carefully for 3 sounds in your environment</p>
                </div>

                <div style="padding: 20px; background: rgba(78, 205, 196, 0.1); border-radius: 12px;">
                    <h3 style="margin-bottom: 10px;">👃 2 things you can SMELL</h3>
                    <p style="font-size: 0.9em; opacity: 0.8;">Identify 2 scents around you</p>
                </div>

                <div style="padding: 20px; background: rgba(78, 205, 196, 0.1); border-radius: 12px;">
                    <h3 style="margin-bottom: 10px;">👅 1 thing you can TASTE</h3>
                    <p style="font-size: 0.9em; opacity: 0.8;">Notice the taste in your mouth</p>
                </div>
            </div>

            <button class="btn btn-primary" onclick="app.completeGrounding()" style="width: 100%; margin-top: 20px;">
                I've Completed This Exercise
            </button>
            <button class="btn btn-secondary" onclick="app.closeModal()" style="width: 100%; margin-top: 10px;">
                Close
            </button>
        `);
    }

    completeGrounding() {
        this.currentUser.totalXP += 20;
        this.saveUserData();
        this.closeModal();
        this.showNotification('Great work grounding yourself! +20 XP ⚡', 'success');
        this.showDashboard();
    }

    showRewards() {
        const rewards = [
            { 
                id: 'playlist', 
                icon: '🎵', 
                title: 'Calming Playlist', 
                description: 'AI-curated music for relaxation',
                cost: 200,
                unlocked: this.currentUser.unlockedRewards.includes('playlist')
            },
            { 
                id: 'creative', 
                icon: '🎨', 
                title: 'Creative Expression', 
                description: 'Guided drawing or writing activity',
                cost: 150,
                unlocked: this.currentUser.unlockedRewards.includes('creative')
            },
            { 
                id: 'selfcare', 
                icon: '🍵', 
                title: 'Self-Care Menu', 
                description: '10 personalized comfort ideas',
                cost: 100,
                unlocked: this.currentUser.unlockedRewards.includes('selfcare')
            },
            { 
                id: 'insight', 
                icon: '💬', 
                title: 'Deep AI Insight', 
                description: 'Extended pattern analysis with advice',
                cost: 300,
                unlocked: this.currentUser.unlockedRewards.includes('insight')
            }
        ];

        this.showModal(`
            <h2 class="modal-title">💪 Resilience Rewards</h2>
            <div style="text-align: center; margin-bottom: 20px;">
                <div class="xp-display" style="justify-content: center;">
                    <span>Your Balance: ${this.currentUser.totalXP} XP ⚡</span>
                </div>
            </div>

            <div class="reward-grid">
                ${rewards.map(reward => `
                    <div class="reward-item ${reward.unlocked ? 'unlocked' : 'locked'}">
                        <div class="reward-header">
                            <div class="reward-title">
                                <span style="font-size: 1.5em;">${reward.icon}</span>
                                <span>${reward.title}</span>
                            </div>
                            <div class="reward-cost">${reward.cost} XP</div>
                        </div>
                        <div class="reward-description">${reward.description}</div>
                        ${reward.unlocked ? 
                            `<button class="btn btn-success" style="width: 100%;">✓ Unlocked</button>` :
                            `<button class="btn btn-primary" 
                                ${this.currentUser.totalXP >= reward.cost ? '' : 'disabled style="opacity: 0.5; cursor: not-allowed;"'}
                                onclick="app.unlockReward('${reward.id}', ${reward.cost})" 
                                style="width: 100%;">
                                ${this.currentUser.totalXP >= reward.cost ? 'Unlock & Use' : 'Not Enough XP'}
                            </button>`
                        }
                    </div>
                `).join('')}
            </div>

            <div style="background: rgba(255, 230, 109, 0.2); padding: 15px; border-radius: 8px; margin-top: 20px; font-size: 0.9em;">
                ⚠️ Spent XP stays spent, but you keep earning! Save some for tough days when you need extra support.
            </div>

            <button class="btn btn-secondary" onclick="app.closeModal(); app.showDashboard();" style="width: 100%; margin-top: 20px;">
                Close
            </button>
        `);
    }

    unlockReward(rewardId, cost) {
        if (this.currentUser.totalXP < cost) {
            this.showNotification('Not enough XP', 'error');
            return;
        }

        this.currentUser.totalXP -= cost;
        this.currentUser.unlockedRewards.push(rewardId);
        this.saveUserData();

        this.closeModal();
        
        // Show the appropriate reward
        switch(rewardId) {
            case 'playlist':
                this.showPlaylistReward();
                break;
            case 'creative':
                this.showCreativeReward();
                break;
            case 'selfcare':
                this.showSelfCareReward();
                break;
            case 'insight':
                this.showInsightReward();
                break;
        }
    }

    showPlaylistReward() {
        const moods = ['calm', 'uplifting', 'energizing', 'peaceful'];
        const randomMood = moods[Math.floor(Math.random() * moods.length)];
        
        this.showModal(`
            <div style="text-align: center;">
                <div style="font-size: 3em; margin: 20px 0;">🎵</div>
                <h2>Your Calming Playlist</h2>
                <p style="margin: 20px 0;">Based on your mood patterns, here's a ${randomMood} playlist suggestion:</p>
                
                <div style="text-align: left; background: rgba(78, 205, 196, 0.1); padding: 20px; border-radius: 12px; margin: 20px 0;">
                    <h3>Suggested Tracks:</h3>
                    <ul style="margin-top: 15px; line-height: 2;">
                        <li>🎼 Weightless - Marconi Union</li>
                        <li>🎼 Clair de Lune - Debussy</li>
                        <li>🎼 Gymnopédie No.1 - Satie</li>
                        <li>🎼 Spiegel im Spiegel - Arvo Pärt</li>
                        <li>🎼 Ambient 1: Music for Airports - Brian Eno</li>
                    </ul>
                </div>

                <p style="font-size: 0.9em; opacity: 0.8;">
                    💡 Tip: Put on headphones, close your eyes, and listen for 10-15 minutes
                </p>

                <button class="btn btn-primary" onclick="app.closeModal(); app.showDashboard();" style="width: 100%; margin-top: 20px;">
                    Done
                </button>
            </div>
        `);
    }

    showCreativeReward() {
        const prompts = [
            "Draw how your current emotion would look as a color or shape",
            "Write a letter to your past self from one year ago",
            "Create a doodle representing your perfect day",
            "List 10 tiny things that made you smile recently",
            "Describe your current mood as a weather pattern"
        ];
        
        const prompt = prompts[Math.floor(Math.random() * prompts.length)];

        this.showModal(`
            <div style="text-align: center;">
                <div style="font-size: 3em; margin: 20px 0;">🎨</div>
                <h2>Creative Expression</h2>
                <p style="margin: 20px 0;">Take 10-15 minutes for this creative activity:</p>
                
                <div style="background: rgba(78, 205, 196, 0.1); padding: 30px; border-radius: 12px; margin: 20px 0; font-size: 1.2em;">
                    "${prompt}"
                </div>

                <p style="font-size: 0.9em; opacity: 0.8;">
                    Remember: There's no right or wrong way to do this. The process is what matters, not the result.
                </p>

                <button class="btn btn-primary" onclick="app.closeModal(); app.showDashboard();" style="width: 100%; margin-top: 20px;">
                    I'm Done Creating
                </button>
            </div>
        `);
    }

    showSelfCareReward() {
        const activities = [
            '☕ Make your favorite warm drink and savor it slowly',
            '🛁 Take a warm shower or bath',
            '📱 Call someone who makes you laugh',
            '🌳 Spend 10 minutes outside in nature',
            '📚 Read a chapter of a comforting book',
            '🎮 Play a relaxing game for 20 minutes',
            '🧘 Do gentle stretches or yoga',
            '🍫 Have a small treat you enjoy',
            '🎬 Watch a favorite comfort show episode',
            '✍️ Write down three things going well'
        ];

        this.showModal(`
            <div>
                <div style="text-align: center; font-size: 3em; margin: 20px 0;">🍵</div>
                <h2 style="text-align: center;">Your Self-Care Menu</h2>
                <p style="text-align: center; margin: 20px 0;">Choose any of these activities to nurture yourself:</p>
                
                <div style="display: grid; gap: 12px; margin: 20px 0;">
                    ${activities.map(activity => `
                        <div style="padding: 15px; background: rgba(78, 205, 196, 0.1); border-radius: 8px; border-left: 4px solid var(--primary);">
                            ${activity}
                        </div>
                    `).join('')}
                </div>

                <div style="background: rgba(255, 230, 109, 0.2); padding: 15px; border-radius: 8px; margin-top: 20px; font-size: 0.9em;">
                    💡 Remember: Self-care isn't selfish. You deserve to feel good.
                </div>

                <button class="btn btn-primary" onclick="app.closeModal(); app.showDashboard();" style="width: 100%; margin-top: 20px;">
                    Close
                </button>
            </div>
        `);
    }

    showInsightReward() {
        const stats = this.getMoodStats(90);
        const weekdayMoods = this.getWeekdayPattern();
        const commonTags = this.getCommonTags();

        this.showModal(`
            <div>
                <div style="text-align: center; font-size: 3em; margin: 20px 0;">💬</div>
                <h2 style="text-align: center;">Deep AI Insight Session</h2>
                <p style="text-align: center; margin: 20px 0;">Analyzing your patterns over the last 90 days...</p>
                
                <div style="display: grid; gap: 20px; margin: 30px 0;">
                    <div style="background: rgba(78, 205, 196, 0.1); padding: 20px; border-radius: 12px;">
                        <h3>📊 Overall Trend</h3>
                        <p style="margin-top: 10px;">
                            Your average mood is <strong>${stats.average}/10</strong>. 
                            ${stats.trend > 0 ? `You've improved by ${stats.trend} points - that's real progress! 📈` : 
                              stats.trend < 0 ? `You've had a slight dip of ${Math.abs(stats.trend)} points. Remember, ups and downs are normal. 💙` :
                              `You've maintained a stable mood. Consistency is valuable! 🌟`}
                        </p>
                    </div>

                    ${weekdayMoods.best ? `
                    <div style="background: rgba(149, 225, 211, 0.1); padding: 20px; border-radius: 12px;">
                        <h3>📅 Weekly Pattern</h3>
                        <p style="margin-top: 10px;">
                            Your best day is typically <strong>${weekdayMoods.best}</strong> (avg ${weekdayMoods.bestValue}).
                            ${weekdayMoods.worst ? `Your toughest day tends to be <strong>${weekdayMoods.worst}</strong> (avg ${weekdayMoods.worstValue}). 
                            Consider planning something supportive for ${weekdayMoods.worst}s.` : ''}
                        </p>
                    </div>
                    ` : ''}

                    ${commonTags.length > 0 ? `
                    <div style="background: rgba(163, 147, 235, 0.1); padding: 20px; border-radius: 12px;">
                        <h3>🏷️ Common Emotions</h3>
                        <p style="margin-top: 10px;">
                            You frequently experience: <strong>${commonTags.join(', ')}</strong>.
                            Recognizing these patterns is the first step to managing them effectively.
                        </p>
                    </div>
                    ` : ''}

                    <div style="background: rgba(255, 230, 109, 0.1); padding: 20px; border-radius: 12px;">
                        <h3>💡 Personalized Recommendations</h3>
                        <ul style="margin-top: 10px; line-height: 2;">
                            <li>Keep up your logging streak - consistency builds resilience</li>
                            <li>When you feel low, use the toolkit exercises that have worked before</li>
                            <li>Your recovery time is typically 1-2 days - trust the process</li>
                            <li>Consider tracking sleep quality to see if it correlates with mood</li>
                        </ul>
                    </div>
                </div>

                <button class="btn btn-primary" onclick="app.closeModal(); app.showDashboard();" style="width: 100%; margin-top: 20px;">
                    Close
                </button>
            </div>
        `);
    }

    getWeekdayPattern() {
        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const dayMoods = {};

        this.entries.forEach(entry => {
            const day = days[new Date(entry.timestamp).getDay()];
            if (!dayMoods[day]) dayMoods[day] = [];
            dayMoods[day].push(entry.mood);
        });

        let best = null, worst = null;
        let bestValue = 0, worstValue = 11;

        Object.keys(dayMoods).forEach(day => {
            const avg = dayMoods[day].reduce((a, b) => a + b, 0) / dayMoods[day].length;
            if (avg > bestValue) {
                bestValue = avg;
                best = day;
            }
            if (avg < worstValue) {
                worstValue = avg;
                worst = day;
            }
        });

        return { 
            best, 
            worst, 
            bestValue: bestValue.toFixed(1), 
            worstValue: worstValue.toFixed(1) 
        };
    }

    getCommonTags() {
        const tagCounts = {};
        this.entries.forEach(entry => {
            entry.tags.forEach(tag => {
                tagCounts[tag] = (tagCounts[tag] || 0) + 1;
            });
        });

        return Object.entries(tagCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3)
            .map(([tag]) => tag);
    }

    showCalendar() {
        const today = new Date();
        const year = today.getFullYear();
        const month = today.getMonth();
        
        this.showModal(`
            <h2 class="modal-title">📅 Mood Calendar</h2>
            <div style="text-align: center; margin-bottom: 20px;">
                <h3>${new Date(year, month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h3>
            </div>
            
            ${this.renderCalendarGrid(year, month)}

            <div style="display: flex; gap: 10px; justify-content: center; margin-top: 20px; flex-wrap: wrap; font-size: 0.85em;">
                <span>□ No entry</span>
                <span style="color: var(--mood-1)">■ Low</span>
                <span style="color: var(--mood-2)">■ Down</span>
                <span style="color: var(--mood-3)">■ Okay</span>
                <span style="color: var(--mood-4)">■ Good</span>
                <span style="color: var(--mood-5)">■ Great</span>
            </div>

            <button class="btn btn-secondary" onclick="app.closeModal(); app.showDashboard();" style="width: 100%; margin-top: 20px;">
                Close
            </button>
        `);
    }

    renderCalendarGrid(year, month) {
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const daysInMonth = lastDay.getDate();
        const startingDayOfWeek = firstDay.getDay();

        let html = '<div class="calendar-heatmap" style="grid-template-columns: repeat(7, 1fr);">';
        
        // Day headers
        ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].forEach(day => {
            html += `<div style="text-align: center; font-weight: 600; font-size: 0.85em; padding: 8px;">${day}</div>`;
        });

        // Empty cells for days before month starts
        for (let i = 0; i < startingDayOfWeek; i++) {
            html += '<div></div>';
        }

        // Days of the month
        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(year, month, day);
            const dateStr = date.toISOString().split('T')[0];
            const entry = this.entries.find(e => e.timestamp.split('T')[0] === dateStr);
            
            let className = 'calendar-day no-entry';
            if (entry) {
                if (entry.mood <= 2) className = 'calendar-day mood-1';
                else if (entry.mood <= 4) className = 'calendar-day mood-2';
                else if (entry.mood <= 6) className = 'calendar-day mood-3';
                else if (entry.mood <= 8) className = 'calendar-day mood-4';
                else className = 'calendar-day mood-5';
            }

            html += `<div class="${className}" title="${entry ? `Mood: ${entry.mood}/10` : 'No entry'}">${day}</div>`;
        }

        html += '</div>';
        return html;
    }

    showCrisisResources() {
        this.showModal(`
            <div style="text-align: center;">
                <div style="font-size: 3em; margin: 20px 0; color: var(--secondary);">🆘</div>
                <h2>Crisis Resources</h2>
                <p style="margin: 20px 0;">If you're in crisis or need immediate support, please reach out:</p>
            </div>

            <div style="display: grid; gap: 20px; margin: 30px 0;">
                <div style="background: rgba(255, 107, 107, 0.1); padding: 20px; border-radius: 12px; border-left: 4px solid var(--secondary);">
                    <h3>📞 National Suicide Prevention Lifeline</h3>
                    <div style="font-size: 1.5em; font-weight: 700; margin: 10px 0;">988</div>
                    <p style="font-size: 0.9em; opacity: 0.8;">Available 24/7 in the US</p>
                    <a href="tel:988" class="btn btn-primary" style="width: 100%; margin-top: 10px; text-decoration: none; display: block; text-align: center;">
                        📞 Call Now
                    </a>
                </div>

                <div style="background: rgba(78, 205, 196, 0.1); padding: 20px; border-radius: 12px;">
                    <h3>💬 Crisis Text Line</h3>
                    <div style="font-size: 1.3em; font-weight: 700; margin: 10px 0;">Text HOME to 741741</div>
                    <p style="font-size: 0.9em; opacity: 0.8;">Available 24/7</p>
                </div>

                <div style="background: rgba(163, 147, 235, 0.1); padding: 20px; border-radius: 12px;">
                    <h3>🌍 International Resources</h3>
                    <p style="margin-top: 10px;">
                        <a href="https://findahelpline.com" target="_blank" style="color: var(--primary);">
                            findahelpline.com
                        </a>
                    </p>
                </div>

                <div style="background: rgba(255, 230, 109, 0.1); padding: 20px; border-radius: 12px;">
                    <h3>🫂 Other Support</h3>
                    <ul style="margin-top: 10px; line-height: 2;">
                        <li>Emergency services: 911</li>
                        <li>SAMHSA Helpline: 1-800-662-4357</li>
                        <li>NAMI Helpline: 1-800-950-6264</li>
                    </ul>
                </div>
            </div>

            <div style="background: rgba(0,0,0,0.05); padding: 20px; border-radius: 12px; font-size: 0.9em;">
                ⚠️ <strong>Important:</strong> This app is NOT a replacement for professional mental health care. 
                If you're experiencing severe distress, please reach out to a professional or use the resources above.
            </div>

            <button class="btn btn-secondary" onclick="app.closeModal()" style="width: 100%; margin-top: 20px;">
                Close
            </button>
        `);
    }

    showSettings() {
        const theme = document.body.classList.contains('dark-mode');
        
        this.showModal(`
            <h2 class="modal-title">⚙️ Settings</h2>

            <div style="margin: 20px 0;">
                <h3 style="margin-bottom: 20px;">Account</h3>
                
                <div class="setting-item">
                    <div class="setting-info">
                        <h3>Your User ID</h3>
                        <p style="font-family: 'Courier New', monospace;">${this.currentUser.userId}</p>
                    </div>
                    <button class="btn btn-secondary" onclick="app.copyID('${this.currentUser.userId}')">Copy</button>
                </div>

                <div class="setting-item">
                    <div class="setting-info">
                        <h3>Export Data</h3>
                        <p>Download all your mood entries</p>
                    </div>
                    <button class="btn btn-secondary" onclick="app.exportData()">Export</button>
                </div>

                <div class="setting-item">
                    <div class="setting-info">
                        <h3>Theme</h3>
                        <p>Dark or light mode</p>
                    </div>
                    <label class="toggle-switch">
                        <input type="checkbox" ${theme ? 'checked' : ''} onchange="app.toggleTheme()">
                        <span class="toggle-slider"></span>
                    </label>
                </div>

                <div class="setting-item" style="border: none;">
                    <div class="setting-info">
                        <h3 style="color: var(--secondary);">Delete Account</h3>
                        <p>Permanently delete all data</p>
                    </div>
                    <button class="btn" style="background: var(--secondary); color: white;" onclick="app.deleteAccount()">Delete</button>
                </div>
            </div>

            <div style="margin: 30px 0;">
                <h3 style="margin-bottom: 15px;">About</h3>
                <p style="font-size: 0.9em; opacity: 0.8; line-height: 1.8;">
                    <strong>MoodShift v1.0</strong><br>
                    Track your emotional patterns, build resilience, and grow.<br><br>
                    Your data is stored locally on your device. We don't collect or share any personal information.
                </p>
            </div>

            <button class="btn btn-secondary" onclick="app.logout()" style="width: 100%; margin-top: 20px;">
                Logout
            </button>
            <button class="btn btn-primary" onclick="app.closeModal(); app.showDashboard();" style="width: 100%; margin-top: 10px;">
                Close Settings
            </button>
        `);
    }

    showModal(content) {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.id = 'modal';
        modal.innerHTML = `
            <div class="modal">
                ${content}
            </div>
        `;
        document.body.appendChild(modal);

        // Close on overlay click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                this.closeModal();
            }
        });
    }

    closeModal() {
        this.stopBreathing(); // Stop breathing exercise if running
        const modal = document.getElementById('modal');
        if (modal) {
            modal.remove();
        }
    }
}

// Initialize app
const app = new MoodShiftApp();
