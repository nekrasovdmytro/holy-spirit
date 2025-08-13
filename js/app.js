/**
 * Main Application JavaScript for Holy Spirit Study Guide
 * Handles UI interactions, module initialization, and study guide functionality
 */

class HolySpiritStudyApp {
    constructor() {
        this.currentModule = 'overview';
        this.isInitialized = false;
        this.modules = ['receiving', 'gifts', 'fruit', 'warnings', 'verses'];
        this.init();
    }

    /**
     * Initialize the application
     */
    async init() {
        if (this.isInitialized) return;

        try {
            // Wait for DOM to be fully loaded
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => this.initializeApp());
            } else {
                this.initializeApp();
            }
        } catch (error) {
            console.error('Error initializing app:', error);
            this.showError('Failed to initialize the study guide. Please refresh the page.');
        }
    }

    /**
     * Initialize all app components
     */
    initializeApp() {
        this.setupEventListeners();
        this.initializeModules();
        this.updateProgressDisplay();
        this.loadStudyAnswers();
        this.setupAutoSave();
        this.initializeServiceWorker();
        this.updateStats();
        
        this.isInitialized = true;
        console.log('Holy Spirit Study Guide initialized successfully');
    }

    /**
     * Setup all event listeners
     */
    setupEventListeners() {
        // Navigation
        this.setupNavigation();
        
        // Module interactions
        this.setupModuleInteractions();
        
        // Search functionality (handled by search.js)
        this.setupSearchIntegration();
        
        // Progress modal
        this.setupProgressModal();
        
        // Filter functionality
        this.setupFilters();
        
        // Mobile navigation
        this.setupMobileNavigation();
        
        // Keyboard shortcuts
        this.setupKeyboardShortcuts();
    }

    /**
     * Setup navigation event listeners
     */
    setupNavigation() {
        const navLinks = document.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const target = link.getAttribute('href').substring(1);
                this.navigateToSection(target);
            });
        });

        // Handle scroll-based navigation highlighting
        window.addEventListener('scroll', () => this.handleScroll());
    }

    /**
     * Navigate to a specific section
     */
    navigateToSection(sectionId) {
        const section = document.getElementById(sectionId);
        if (section) {
            // Update active nav link
            document.querySelectorAll('.nav-link').forEach(link => {
                link.classList.remove('active');
            });
            document.querySelector(`[href="#${sectionId}"]`)?.classList.add('active');

            // Smooth scroll to section
            section.scrollIntoView({ behavior: 'smooth', block: 'start' });
            
            this.currentModule = sectionId;
        }
    }

    /**
     * Handle scroll events for navigation highlighting
     */
    handleScroll() {
        const sections = ['overview', 'receiving', 'gifts', 'fruit', 'warnings', 'verses'];
        const scrollPos = window.scrollY + 100;

        sections.forEach(sectionId => {
            const section = document.getElementById(sectionId);
            if (section) {
                const top = section.offsetTop;
                const height = section.offsetHeight;

                if (scrollPos >= top && scrollPos < top + height) {
                    if (this.currentModule !== sectionId) {
                        this.currentModule = sectionId;
                        this.updateActiveNavigation(sectionId);
                    }
                }
            }
        });
    }

    /**
     * Update active navigation item
     */
    updateActiveNavigation(sectionId) {
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });
        document.querySelector(`[href="#${sectionId}"]`)?.classList.add('active');
    }

    /**
     * Setup module-specific interactions
     */
    setupModuleInteractions() {
        // Bookmark toggles
        document.addEventListener('click', (e) => {
            if (e.target.matches('.bookmark-toggle') || e.target.matches('.bookmark-toggle *')) {
                const button = e.target.closest('.bookmark-toggle');
                this.handleModuleBookmark(button);
            }
        });

        // Complete toggles
        document.addEventListener('click', (e) => {
            if (e.target.matches('.complete-toggle') || e.target.matches('.complete-toggle *')) {
                const button = e.target.closest('.complete-toggle');
                this.handleModuleComplete(button);
            }
        });

        // Verse bookmarks
        document.addEventListener('click', (e) => {
            if (e.target.matches('.verse-bookmark') || e.target.matches('.verse-bookmark *')) {
                const button = e.target.closest('.verse-bookmark');
                this.handleVerseBookmark(button);
            }
        });

        // Verse copy
        document.addEventListener('click', (e) => {
            if (e.target.matches('.verse-copy') || e.target.matches('.verse-copy *')) {
                const button = e.target.closest('.verse-copy');
                this.handleVerseCopy(button);
            }
        });

        // Study answer inputs
        document.addEventListener('input', (e) => {
            if (e.target.matches('.answer-input')) {
                this.handleAnswerInput(e.target);
            }
        });
    }

    /**
     * Handle module bookmark toggle
     */
    handleModuleBookmark(button) {
        const moduleId = button.getAttribute('data-module');
        button.classList.toggle('active');
        
        const icon = button.querySelector('i');
        if (button.classList.contains('active')) {
            icon.className = 'fas fa-bookmark';
            this.showNotification(`${this.getModuleTitle(moduleId)} bookmarked!`);
        } else {
            icon.className = 'far fa-bookmark';
            this.showNotification(`${this.getModuleTitle(moduleId)} bookmark removed.`);
        }
    }

    /**
     * Handle module completion toggle
     */
    handleModuleComplete(button) {
        const moduleId = button.getAttribute('data-module');
        const isCompleted = studyStorage.isModuleCompleted(moduleId);
        
        if (isCompleted) {
            studyStorage.uncompleteModule(moduleId);
            button.classList.remove('completed');
            button.innerHTML = '<i class="fas fa-check"></i> Mark Complete';
            this.showNotification(`${this.getModuleTitle(moduleId)} marked as incomplete.`);
        } else {
            studyStorage.completeModule(moduleId);
            button.classList.add('completed');
            button.innerHTML = '<i class="fas fa-check-circle"></i> Completed';
            this.showNotification(`${this.getModuleTitle(moduleId)} completed! 🎉`);
            this.showCompletionCelebration();
        }
        
        this.updateProgressDisplay();
        this.updateStats();
    }

    /**
     * Handle verse bookmark toggle
     */
    handleVerseBookmark(button) {
        const reference = button.getAttribute('data-reference');
        const verse = this.findVerseByReference(reference);
        
        if (!verse) {
            this.showError('Verse not found.');
            return;
        }

        const isBookmarked = studyStorage.isVerseBookmarked(reference);
        
        if (isBookmarked) {
            studyStorage.removeBookmark(reference);
            button.classList.remove('bookmarked');
            button.title = 'Bookmark verse';
            this.showNotification('Bookmark removed.');
        } else {
            studyStorage.bookmarkVerse(verse);
            button.classList.add('bookmarked');
            button.title = 'Remove bookmark';
            this.showNotification('Verse bookmarked! 📌');
        }
        
        this.updateStats();
    }

    /**
     * Handle verse copy to clipboard
     */
    async handleVerseCopy(button) {
        const reference = button.getAttribute('data-reference');
        const verse = this.findVerseByReference(reference);
        
        if (!verse) {
            this.showError('Verse not found.');
            return;
        }

        const textToCopy = `"${verse.text}" - ${verse.reference}`;
        
        try {
            await navigator.clipboard.writeText(textToCopy);
            this.showNotification('Verse copied to clipboard! 📋');
            
            // Visual feedback
            const originalText = button.innerHTML;
            button.innerHTML = '<i class="fas fa-check"></i>';
            setTimeout(() => {
                button.innerHTML = originalText;
            }, 1000);
        } catch (error) {
            console.error('Failed to copy text:', error);
            this.showError('Failed to copy verse. Please try again.');
        }
    }

    /**
     * Handle study answer input
     */
    handleAnswerInput(input) {
        const questionId = input.getAttribute('data-question');
        const answer = input.value;
        
        // Debounce saving to avoid excessive storage writes
        clearTimeout(this.saveTimeout);
        this.saveTimeout = setTimeout(() => {
            studyStorage.saveStudyAnswer(questionId, answer);
        }, 1000);
    }

    /**
     * Initialize all study modules with verse content
     */
    initializeModules() {
        this.modules.forEach(moduleId => {
            this.populateModuleVerses(moduleId);
            this.updateModuleStatus(moduleId);
        });
    }

    /**
     * Populate verses for a specific module
     */
    populateModuleVerses(moduleId) {
        const verseContainer = document.querySelector(`[data-topic="${moduleId}"]`);
        if (!verseContainer) return;

        let verses = [];
        
        if (moduleId === 'verses') {
            // All verses module - get all verses from all categories
            verses = getAllVerses();
        } else {
            // Specific topic module
            verses = getVersesByTopic(moduleId);
        }

        if (verses.length === 0) {
            verseContainer.innerHTML = '<p class="text-muted">No verses found for this topic.</p>';
            return;
        }

        // Group verses by book for better organization
        const groupedVerses = this.groupVersesByBook(verses);
        
        let html = '';
        Object.keys(groupedVerses).forEach(book => {
            html += `
                <div class="verse-group">
                    <h4>${book}</h4>
                    ${groupedVerses[book].map(verse => this.renderVerse(verse)).join('')}
                </div>
            `;
        });
        
        verseContainer.innerHTML = html;
    }

    /**
     * Group verses by Bible book
     */
    groupVersesByBook(verses) {
        const grouped = {};
        
        verses.forEach(verse => {
            const book = verse.reference.split(' ')[0];
            const bookName = book === '1' || book === '2' ? 
                verse.reference.split(' ').slice(0, 2).join(' ') : book;
                
            if (!grouped[bookName]) {
                grouped[bookName] = [];
            }
            grouped[bookName].push(verse);
        });
        
        // Sort books by biblical order (simplified)
        const bookOrder = [
            'Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy',
            'Joshua', 'Judges', 'Ruth', '1 Samuel', '2 Samuel',
            '1 Kings', '2 Kings', '1 Chronicles', '2 Chronicles',
            'Ezra', 'Nehemiah', 'Esther', 'Job', 'Psalms', 'Proverbs',
            'Ecclesiastes', 'Song', 'Isaiah', 'Jeremiah', 'Lamentations',
            'Ezekiel', 'Daniel', 'Hosea', 'Joel', 'Amos', 'Obadiah',
            'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah',
            'Haggai', 'Zechariah', 'Malachi', 'Matthew', 'Mark',
            'Luke', 'John', 'Acts', 'Romans', '1 Corinthians',
            '2 Corinthians', 'Galatians', 'Ephesians', 'Philippians',
            'Colossians', '1 Thessalonians', '2 Thessalonians',
            '1 Timothy', '2 Timothy', 'Titus', 'Philemon', 'Hebrews',
            'James', '1 Peter', '2 Peter', '1 John', '2 John',
            '3 John', 'Jude', 'Revelation'
        ];
        
        const sortedGrouped = {};
        bookOrder.forEach(book => {
            if (grouped[book]) {
                sortedGrouped[book] = grouped[book];
            }
        });
        
        return sortedGrouped;
    }

    /**
     * Render individual verse HTML
     */
    renderVerse(verse) {
        const isBookmarked = studyStorage.isVerseBookmarked(verse.reference);
        
        return `
            <div class="verse" data-reference="${verse.reference}">
                <div class="verse-header">
                    <div class="verse-reference">${verse.reference}</div>
                    <div class="verse-actions">
                        <button class="verse-bookmark ${isBookmarked ? 'bookmarked' : ''}" 
                                data-reference="${verse.reference}" 
                                title="${isBookmarked ? 'Remove bookmark' : 'Bookmark verse'}">
                            <i class="fas fa-bookmark"></i>
                        </button>
                        <button class="verse-copy" 
                                data-reference="${verse.reference}" 
                                title="Copy verse">
                            <i class="fas fa-copy"></i>
                        </button>
                    </div>
                </div>
                <div class="verse-text">${verse.text}</div>
                ${verse.notes ? `<div class="verse-notes">${verse.notes}</div>` : ''}
                ${verse.crossReferences && verse.crossReferences.length > 0 ? `
                    <div class="verse-cross-refs">
                        <strong>Cross References:</strong> 
                        ${verse.crossReferences.map(ref => `<span class="cross-ref">${ref}</span>`).join(', ')}
                    </div>
                ` : ''}
            </div>
        `;
    }

    /**
     * Update module status (completed/bookmarked)
     */
    updateModuleStatus(moduleId) {
        const completeButton = document.querySelector(`[data-module="${moduleId}"].complete-toggle`);
        if (completeButton && studyStorage.isModuleCompleted(moduleId)) {
            completeButton.classList.add('completed');
            completeButton.innerHTML = '<i class="fas fa-check-circle"></i> Completed';
        }
    }

    /**
     * Setup search integration
     */
    setupSearchIntegration() {
        // Handle search result actions
        document.addEventListener('click', (e) => {
            if (e.target.matches('.goto-verse') || e.target.matches('.goto-verse *')) {
                const button = e.target.closest('.goto-verse');
                const reference = button.getAttribute('data-reference');
                this.goToVerse(reference);
            }
        });
    }

    /**
     * Navigate to a specific verse
     */
    goToVerse(reference) {
        const verseElement = document.querySelector(`[data-reference="${reference}"]`);
        if (verseElement) {
            // Close search
            if (window.studySearch) {
                window.studySearch.hideSearchContainer();
            }
            
            // Scroll to verse
            verseElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
            
            // Highlight verse temporarily
            verseElement.classList.add('highlighted');
            setTimeout(() => {
                verseElement.classList.remove('highlighted');
            }, 3000);
        }
    }

    /**
     * Setup progress modal
     */
    setupProgressModal() {
        const progressToggle = document.querySelector('.progress-toggle');
        const progressModal = document.getElementById('progressModal');
        const modalClose = progressModal?.querySelector('.modal-close');

        if (progressToggle) {
            progressToggle.addEventListener('click', () => {
                this.showProgressModal();
            });
        }

        if (modalClose) {
            modalClose.addEventListener('click', () => {
                this.hideProgressModal();
            });
        }

        if (progressModal) {
            progressModal.addEventListener('click', (e) => {
                if (e.target === progressModal) {
                    this.hideProgressModal();
                }
            });
        }
    }

    /**
     * Show progress modal
     */
    showProgressModal() {
        const modal = document.getElementById('progressModal');
        if (modal) {
            this.updateProgressModal();
            modal.classList.add('active');
        }
    }

    /**
     * Hide progress modal
     */
    hideProgressModal() {
        const modal = document.getElementById('progressModal');
        if (modal) {
            modal.classList.remove('active');
        }
    }

    /**
     * Update progress modal content
     */
    updateProgressModal() {
        const stats = studyStorage.getStudyStats();
        
        // Update progress circle
        const progressCircle = document.querySelector('.progress-ring-circle');
        const progressText = document.querySelector('.progress-percentage');
        
        if (progressCircle && progressText) {
            const circumference = 2 * Math.PI * 54; // radius = 54
            const offset = circumference - (stats.progress / 100) * circumference;
            progressCircle.style.strokeDashoffset = offset;
            progressText.textContent = `${stats.progress}%`;
        }

        // Update progress details
        const modulesCompleted = document.getElementById('modulesCompleted');
        const versesBookmarked = document.getElementById('versesBookmarked');
        const studyTime = document.getElementById('studyTime');

        if (modulesCompleted) modulesCompleted.textContent = `${stats.completedModules}/${stats.totalModules}`;
        if (versesBookmarked) versesBookmarked.textContent = stats.bookmarkedVerses;
        if (studyTime) studyTime.textContent = stats.studyTime;

        // Update bookmarked verses list
        this.updateBookmarkedList();
    }

    /**
     * Update bookmarked verses list in progress modal
     */
    updateBookmarkedList() {
        const bookmarkedList = document.getElementById('bookmarkedList');
        if (!bookmarkedList) return;

        const bookmarkedVerses = studyStorage.getBookmarkedVerses();
        
        if (bookmarkedVerses.length === 0) {
            bookmarkedList.innerHTML = '<p class="text-muted">No verses bookmarked yet.</p>';
            return;
        }

        const html = bookmarkedVerses.map(verse => `
            <div class="bookmarked-item">
                <div class="bookmarked-reference">${verse.reference}</div>
                <div class="bookmarked-text">${verse.text.substring(0, 100)}${verse.text.length > 100 ? '...' : ''}</div>
            </div>
        `).join('');

        bookmarkedList.innerHTML = html;
    }

    /**
     * Setup filters for the verses section
     */
    setupFilters() {
        const filterToggle = document.querySelector('.filter-toggle');
        const filterOptions = document.querySelector('.filter-options');

        if (filterToggle) {
            filterToggle.addEventListener('click', (e) => {
                e.stopPropagation();
                filterOptions?.classList.toggle('active');
            });
        }

        if (filterOptions) {
            document.addEventListener('click', (e) => {
                if (!filterOptions.contains(e.target)) {
                    filterOptions.classList.remove('active');
                }
            });

            // Handle filter changes
            filterOptions.addEventListener('change', (e) => {
                if (e.target.type === 'checkbox') {
                    this.handleFilterChange();
                }
            });
        }
    }

    /**
     * Handle filter changes
     */
    handleFilterChange() {
        const checkboxes = document.querySelectorAll('.filter-options input[type="checkbox"]');
        const selectedFilters = Array.from(checkboxes)
            .filter(cb => cb.checked && cb.value !== 'all')
            .map(cb => cb.value);

        const allCheckbox = document.querySelector('.filter-options input[value="all"]');
        
        // If "All" is checked, uncheck others
        if (allCheckbox?.checked) {
            checkboxes.forEach(cb => {
                if (cb.value !== 'all') cb.checked = false;
            });
            this.applyFilters(['all']);
        } else if (selectedFilters.length === 0) {
            // If no filters selected, show all
            allCheckbox.checked = true;
            this.applyFilters(['all']);
        } else {
            this.applyFilters(selectedFilters);
        }
    }

    /**
     * Apply filters to verses display
     */
    applyFilters(filters) {
        const versesContainer = document.querySelector('[data-topic="verses"]');
        if (!versesContainer) return;

        if (filters.includes('all')) {
            this.populateModuleVerses('verses');
            return;
        }

        let filteredVerses = [];
        
        filters.forEach(filter => {
            if (filter === 'john') {
                filteredVerses.push(...getJohnVerses());
            } else {
                filteredVerses.push(...getVersesByTopic(filter));
            }
        });

        // Remove duplicates
        const uniqueVerses = filteredVerses.filter((verse, index, self) =>
            index === self.findIndex(v => v.reference === verse.reference)
        );

        this.displayFilteredVerses(uniqueVerses, versesContainer);
    }

    /**
     * Display filtered verses
     */
    displayFilteredVerses(verses, container) {
        if (verses.length === 0) {
            container.innerHTML = '<p class="text-muted">No verses match the selected filters.</p>';
            return;
        }

        const groupedVerses = this.groupVersesByBook(verses);
        
        let html = '';
        Object.keys(groupedVerses).forEach(book => {
            html += `
                <div class="verse-group">
                    <h4>${book}</h4>
                    ${groupedVerses[book].map(verse => this.renderVerse(verse)).join('')}
                </div>
            `;
        });
        
        container.innerHTML = html;
    }

    /**
     * Setup mobile navigation
     */
    setupMobileNavigation() {
        const navToggle = document.querySelector('.nav-toggle');
        const navList = document.querySelector('.nav-list');

        if (navToggle && navList) {
            navToggle.addEventListener('click', () => {
                navList.classList.toggle('active');
            });

            // Close nav when clicking outside
            document.addEventListener('click', (e) => {
                if (!navToggle.contains(e.target) && !navList.contains(e.target)) {
                    navList.classList.remove('active');
                }
            });
        }
    }

    /**
     * Setup keyboard shortcuts
     */
    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Escape to close modals/search
            if (e.key === 'Escape') {
                this.hideProgressModal();
                if (window.studySearch) {
                    window.studySearch.hideSearchContainer();
                }
            }

            // Number keys for quick navigation (1-5)
            if (e.key >= '1' && e.key <= '5' && !e.target.matches('input, textarea')) {
                const moduleIndex = parseInt(e.key) - 1;
                const moduleId = ['receiving', 'gifts', 'fruit', 'warnings', 'verses'][moduleIndex];
                if (moduleId) {
                    this.navigateToSection(moduleId);
                }
            }
        });
    }

    /**
     * Load saved study answers
     */
    loadStudyAnswers() {
        const answerInputs = document.querySelectorAll('.answer-input');
        answerInputs.forEach(input => {
            const questionId = input.getAttribute('data-question');
            const savedAnswer = studyStorage.getStudyAnswer(questionId);
            if (savedAnswer) {
                input.value = savedAnswer;
            }
        });
    }

    /**
     * Setup auto-save functionality
     */
    setupAutoSave() {
        setInterval(() => {
            // Auto-save any unsaved answers
            const answerInputs = document.querySelectorAll('.answer-input');
            answerInputs.forEach(input => {
                const questionId = input.getAttribute('data-question');
                const currentAnswer = input.value;
                const savedAnswer = studyStorage.getStudyAnswer(questionId);
                
                if (currentAnswer !== savedAnswer) {
                    studyStorage.saveStudyAnswer(questionId, currentAnswer);
                }
            });
        }, 60000); // Auto-save every minute
    }

    /**
     * Initialize service worker
     */
    async initializeServiceWorker() {
        if ('serviceWorker' in navigator) {
            try {
                await navigator.serviceWorker.register('/sw.js');
                console.log('Service worker registered successfully');
            } catch (error) {
                console.log('Service worker registration failed:', error);
            }
        }
    }

    /**
     * Update progress display in header
     */
    updateProgressDisplay() {
        const progressIndicator = document.querySelector('.progress-indicator');
        if (progressIndicator) {
            const progress = studyStorage.getProgress();
            progressIndicator.textContent = `${progress}%`;
        }
    }

    /**
     * Update statistics in hero section
     */
    updateStats() {
        const totalVersesCount = document.getElementById('totalVersesCount');
        const completedCount = document.getElementById('completedCount');

        if (totalVersesCount) {
            const totalVerses = getAllVerses().length;
            totalVersesCount.textContent = totalVerses;
        }

        if (completedCount) {
            const completed = studyStorage.getCompletedModules().length;
            completedCount.textContent = completed;
        }
    }

    /**
     * Find verse by reference
     */
    findVerseByReference(reference) {
        const allVerses = getAllVerses();
        return allVerses.find(verse => verse.reference === reference);
    }

    /**
     * Get module title by ID
     */
    getModuleTitle(moduleId) {
        const titles = {
            'receiving': 'Receiving the Holy Spirit',
            'gifts': 'Gifts of the Holy Spirit',
            'fruit': 'Fruit of the Holy Spirit',
            'warnings': 'Warnings and Sins Against the Holy Spirit',
            'verses': 'Complete Verse Collection'
        };
        return titles[moduleId] || 'Study Module';
    }

    /**
     * Show notification message
     */
    showNotification(message, type = 'success') {
        // Create notification element if it doesn't exist
        let notification = document.getElementById('notification');
        if (!notification) {
            notification = document.createElement('div');
            notification.id = 'notification';
            notification.className = 'notification';
            document.body.appendChild(notification);
        }

        notification.textContent = message;
        notification.className = `notification ${type} active`;

        // Auto-hide after 3 seconds
        setTimeout(() => {
            notification.classList.remove('active');
        }, 3000);
    }

    /**
     * Show error message
     */
    showError(message) {
        this.showNotification(message, 'error');
    }

    /**
     * Show completion celebration
     */
    showCompletionCelebration() {
        // Add celebration animation or confetti effect
        const celebration = document.createElement('div');
        celebration.className = 'celebration';
        celebration.innerHTML = '🎉';
        document.body.appendChild(celebration);

        setTimeout(() => {
            celebration.remove();
        }, 2000);
    }

    /**
     * Export study data
     */
    exportStudyData() {
        const data = studyStorage.exportData();
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `holy-spirit-study-backup-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        
        URL.revokeObjectURL(url);
        this.showNotification('Study data exported successfully! 💾');
    }
}

// CSS for notifications and celebrations
const styles = `
    .notification {
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 12px 20px;
        border-radius: 8px;
        color: white;
        font-weight: 500;
        z-index: 10000;
        transform: translateX(400px);
        transition: transform 0.3s ease;
        max-width: 300px;
    }

    .notification.active {
        transform: translateX(0);
    }

    .notification.success {
        background-color: #27ae60;
    }

    .notification.error {
        background-color: #e74c3c;
    }

    .verse.highlighted {
        background-color: #fff3cd;
        border-color: #ffc107;
        transform: scale(1.02);
        box-shadow: 0 4px 20px rgba(255, 193, 7, 0.3);
    }

    .celebration {
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        font-size: 3rem;
        z-index: 10000;
        animation: celebrate 2s ease-out;
        pointer-events: none;
    }

    @keyframes celebrate {
        0% {
            transform: translate(-50%, -50%) scale(0);
            opacity: 0;
        }
        50% {
            transform: translate(-50%, -50%) scale(1.2);
            opacity: 1;
        }
        100% {
            transform: translate(-50%, -50%) scale(1);
            opacity: 0;
        }
    }

    .verse-cross-refs {
        margin-top: 1rem;
        padding: 0.75rem;
        background-color: #f8f9fa;
        border-radius: 6px;
        font-size: 0.875rem;
        border-left: 3px solid #6c757d;
    }

    .cross-ref {
        display: inline-block;
        background-color: #e9ecef;
        padding: 2px 8px;
        border-radius: 4px;
        margin: 2px;
        font-weight: 500;
    }
`;

// Add styles to document
const styleSheet = document.createElement('style');
styleSheet.textContent = styles;
document.head.appendChild(styleSheet);

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    window.holySpiritApp = new HolySpiritStudyApp();
});

// Export for testing or external access
if (typeof module !== 'undefined' && module.exports) {
    module.exports = HolySpiritStudyApp;
}
