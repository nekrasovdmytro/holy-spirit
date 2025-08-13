/**
 * Local Storage Management for Holy Spirit Study Guide
 * Handles user progress, bookmarks, and study data persistence
 */

class StudyStorage {
    constructor() {
        this.storageKey = 'holySpirit_studyData';
        this.defaultData = {
            completedModules: [],
            bookmarkedVerses: [],
            studyAnswers: {},
            studyTime: 0,
            lastVisit: null,
            progress: 0,
            settings: {
                theme: 'light',
                fontSize: 'medium',
                autoSave: true
            }
        };
        this.data = this.loadData();
        this.initializeTracking();
    }

    /**
     * Load data from localStorage or return default data
     */
    loadData() {
        try {
            const stored = localStorage.getItem(this.storageKey);
            if (stored) {
                const parsed = JSON.parse(stored);
                // Merge with default data to handle new properties
                return { ...this.defaultData, ...parsed };
            }
        } catch (error) {
            console.warn('Error loading study data:', error);
        }
        return { ...this.defaultData };
    }

    /**
     * Save data to localStorage
     */
    saveData() {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(this.data));
            return true;
        } catch (error) {
            console.error('Error saving study data:', error);
            return false;
        }
    }

    /**
     * Initialize tracking for study time and activity
     */
    initializeTracking() {
        this.startTime = Date.now();
        this.data.lastVisit = new Date().toISOString();
        
        // Track page visibility for accurate study time
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.updateStudyTime();
            } else {
                this.startTime = Date.now();
            }
        });

        // Save data periodically
        setInterval(() => {
            this.updateStudyTime();
            this.saveData();
        }, 30000); // Save every 30 seconds

        // Save data when page unloads
        window.addEventListener('beforeunload', () => {
            this.updateStudyTime();
            this.saveData();
        });
    }

    /**
     * Update accumulated study time
     */
    updateStudyTime() {
        if (!document.hidden && this.startTime) {
            const sessionTime = Math.floor((Date.now() - this.startTime) / 1000);
            this.data.studyTime += sessionTime;
            this.startTime = Date.now();
        }
    }

    /**
     * Mark a module as completed
     */
    completeModule(moduleId) {
        if (!this.data.completedModules.includes(moduleId)) {
            this.data.completedModules.push(moduleId);
            this.updateProgress();
            this.saveData();
            return true;
        }
        return false;
    }

    /**
     * Mark a module as incomplete
     */
    uncompleteModule(moduleId) {
        const index = this.data.completedModules.indexOf(moduleId);
        if (index > -1) {
            this.data.completedModules.splice(index, 1);
            this.updateProgress();
            this.saveData();
            return true;
        }
        return false;
    }

    /**
     * Check if a module is completed
     */
    isModuleCompleted(moduleId) {
        return this.data.completedModules.includes(moduleId);
    }

    /**
     * Get all completed modules
     */
    getCompletedModules() {
        return [...this.data.completedModules];
    }

    /**
     * Add a verse to bookmarks
     */
    bookmarkVerse(verseData) {
        const bookmark = {
            reference: verseData.reference,
            text: verseData.text,
            topic: verseData.topic,
            timestamp: new Date().toISOString()
        };

        // Check if already bookmarked
        const existing = this.data.bookmarkedVerses.find(
            v => v.reference === verseData.reference
        );

        if (!existing) {
            this.data.bookmarkedVerses.push(bookmark);
            this.saveData();
            return true;
        }
        return false;
    }

    /**
     * Remove a verse from bookmarks
     */
    removeBookmark(reference) {
        const index = this.data.bookmarkedVerses.findIndex(
            v => v.reference === reference
        );

        if (index > -1) {
            this.data.bookmarkedVerses.splice(index, 1);
            this.saveData();
            return true;
        }
        return false;
    }

    /**
     * Check if a verse is bookmarked
     */
    isVerseBookmarked(reference) {
        return this.data.bookmarkedVerses.some(v => v.reference === reference);
    }

    /**
     * Get all bookmarked verses
     */
    getBookmarkedVerses() {
        return [...this.data.bookmarkedVerses];
    }

    /**
     * Save study answer for a question
     */
    saveStudyAnswer(questionId, answer) {
        this.data.studyAnswers[questionId] = {
            answer: answer,
            timestamp: new Date().toISOString()
        };
        this.saveData();
    }

    /**
     * Get study answer for a question
     */
    getStudyAnswer(questionId) {
        return this.data.studyAnswers[questionId]?.answer || '';
    }

    /**
     * Get all study answers
     */
    getAllStudyAnswers() {
        return { ...this.data.studyAnswers };
    }

    /**
     * Update overall progress percentage
     */
    updateProgress() {
        const totalModules = 5; // Total number of study modules
        const completedCount = this.data.completedModules.length;
        this.data.progress = Math.round((completedCount / totalModules) * 100);
    }

    /**
     * Get current progress percentage
     */
    getProgress() {
        return this.data.progress;
    }

    /**
     * Get study time in minutes
     */
    getStudyTimeMinutes() {
        this.updateStudyTime();
        return Math.floor(this.data.studyTime / 60);
    }

    /**
     * Get study time formatted as string
     */
    getStudyTimeFormatted() {
        const totalMinutes = this.getStudyTimeMinutes();
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;
        
        if (hours > 0) {
            return `${hours}h ${minutes}m`;
        }
        return `${minutes}m`;
    }

    /**
     * Get study statistics
     */
    getStudyStats() {
        return {
            completedModules: this.data.completedModules.length,
            totalModules: 5,
            progress: this.getProgress(),
            bookmarkedVerses: this.data.bookmarkedVerses.length,
            studyTime: this.getStudyTimeFormatted(),
            lastVisit: this.data.lastVisit,
            answeredQuestions: Object.keys(this.data.studyAnswers).length
        };
    }

    /**
     * Export study data for backup
     */
    exportData() {
        this.updateStudyTime();
        const exportData = {
            ...this.data,
            exportDate: new Date().toISOString(),
            version: '1.0'
        };
        return JSON.stringify(exportData, null, 2);
    }

    /**
     * Import study data from backup
     */
    importData(jsonData) {
        try {
            const imported = JSON.parse(jsonData);
            // Validate the data structure
            if (imported && typeof imported === 'object') {
                this.data = { ...this.defaultData, ...imported };
                this.saveData();
                return true;
            }
        } catch (error) {
            console.error('Error importing study data:', error);
        }
        return false;
    }

    /**
     * Reset all study data
     */
    resetData() {
        this.data = { ...this.defaultData };
        this.saveData();
        return true;
    }

    /**
     * Update user settings
     */
    updateSettings(newSettings) {
        this.data.settings = { ...this.data.settings, ...newSettings };
        this.saveData();
    }

    /**
     * Get user settings
     */
    getSettings() {
        return { ...this.data.settings };
    }

    /**
     * Get insights about study patterns
     */
    getStudyInsights() {
        const stats = this.getStudyStats();
        const insights = [];

        // Progress insights
        if (stats.progress === 100) {
            insights.push("🎉 Congratulations! You've completed all study modules!");
        } else if (stats.progress >= 75) {
            insights.push("🌟 You're almost done! Keep up the great work!");
        } else if (stats.progress >= 50) {
            insights.push("📚 You're making great progress in your study!");
        } else if (stats.progress >= 25) {
            insights.push("🌱 You've made a good start on your spiritual journey!");
        }

        // Bookmark insights
        if (stats.bookmarkedVerses >= 10) {
            insights.push("📌 You're building a great collection of favorite verses!");
        } else if (stats.bookmarkedVerses >= 5) {
            insights.push("🔖 You're bookmarking verses that speak to you!");
        }

        // Study time insights
        const totalMinutes = this.getStudyTimeMinutes();
        if (totalMinutes >= 120) {
            insights.push("⏰ You've dedicated significant time to studying the Holy Spirit!");
        } else if (totalMinutes >= 60) {
            insights.push("📖 You're investing quality time in biblical study!");
        }

        return insights;
    }
}

// Create global instance
const studyStorage = new StudyStorage();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = StudyStorage;
}
