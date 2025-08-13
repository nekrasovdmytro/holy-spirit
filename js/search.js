/**
 * Search Functionality for Holy Spirit Study Guide
 * Provides comprehensive search capabilities across all Bible verses and content
 */

class StudySearch {
    constructor() {
        this.searchIndex = this.buildSearchIndex();
        this.lastSearchQuery = '';
        this.searchHistory = this.loadSearchHistory();
        this.initializeSearch();
    }

    /**
     * Build a search index for faster searching
     */
    buildSearchIndex() {
        const index = {
            verses: [],
            words: new Map(),
            references: new Map(),
            topics: new Map()
        };

        // Get all verses from BIBLE_DATA
        const allVerses = getAllVerses();
        
        allVerses.forEach((verse, verseIndex) => {
            // Add verse to index
            index.verses.push(verse);

            // Index reference
            const ref = verse.reference.toLowerCase();
            if (!index.references.has(ref)) {
                index.references.set(ref, []);
            }
            index.references.get(ref).push(verseIndex);

            // Index topic
            const topic = verse.topicLabel.toLowerCase();
            if (!index.topics.has(topic)) {
                index.topics.set(topic, []);
            }
            index.topics.get(topic).push(verseIndex);

            // Index words from text and notes
            const textWords = this.extractWords(verse.text + ' ' + verse.notes);
            textWords.forEach(word => {
                if (!index.words.has(word)) {
                    index.words.set(word, []);
                }
                index.words.get(word).push(verseIndex);
            });
        });

        return index;
    }

    /**
     * Extract and normalize words for indexing
     */
    extractWords(text) {
        return text.toLowerCase()
            .replace(/[^\w\s]/g, ' ') // Remove punctuation
            .split(/\s+/)
            .filter(word => word.length > 2) // Filter out short words
            .filter(word => !this.isStopWord(word));
    }

    /**
     * Check if a word is a stop word (common words to ignore)
     */
    isStopWord(word) {
        const stopWords = new Set([
            'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had', 
            'her', 'was', 'one', 'our', 'out', 'day', 'get', 'has', 'him', 'his', 
            'how', 'its', 'may', 'new', 'now', 'old', 'see', 'two', 'way', 'who', 
            'boy', 'did', 'man', 'men', 'too', 'any', 'she', 'use', 'what', 'when',
            'will', 'with', 'have', 'this', 'that', 'they', 'them', 'there', 'their',
            'from', 'were', 'been', 'said', 'each', 'which', 'into', 'than', 'more',
            'very', 'what', 'know', 'just', 'first', 'also', 'after', 'back', 'other',
            'many', 'then', 'well', 'come', 'could', 'like', 'over', 'think', 'where',
            'through', 'before', 'here', 'only', 'good', 'same', 'being', 'does'
        ]);
        return stopWords.has(word);
    }

    /**
     * Initialize search functionality
     */
    initializeSearch() {
        this.setupEventListeners();
        this.loadSearchHistory();
    }

    /**
     * Setup event listeners for search elements
     */
    setupEventListeners() {
        const searchInput = document.getElementById('searchInput');
        const searchBtn = document.getElementById('searchBtn');
        const searchToggle = document.querySelector('.search-toggle');
        const closeSearch = document.getElementById('closeSearch');
        const searchContainer = document.getElementById('searchContainer');

        if (searchToggle) {
            searchToggle.addEventListener('click', () => {
                this.toggleSearchContainer();
            });
        }

        if (closeSearch) {
            closeSearch.addEventListener('click', () => {
                this.hideSearchContainer();
            });
        }

        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.handleSearchInput(e.target.value);
            });

            searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.performSearch(e.target.value);
                }
            });

            // Add autocomplete functionality
            searchInput.addEventListener('focus', () => {
                this.showSearchSuggestions();
            });
        }

        if (searchBtn) {
            searchBtn.addEventListener('click', () => {
                const query = searchInput ? searchInput.value : '';
                this.performSearch(query);
            });
        }

        // Close search when clicking outside
        document.addEventListener('click', (e) => {
            if (searchContainer && !searchContainer.contains(e.target) && 
                !searchToggle.contains(e.target)) {
                this.hideSearchContainer();
            }
        });

        // Keyboard shortcut for search (Ctrl+K or Cmd+K)
        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                this.toggleSearchContainer();
                if (searchInput) {
                    searchInput.focus();
                }
            }
        });
    }

    /**
     * Toggle search container visibility
     */
    toggleSearchContainer() {
        const searchContainer = document.getElementById('searchContainer');
        if (searchContainer) {
            searchContainer.classList.toggle('active');
            const searchInput = document.getElementById('searchInput');
            if (searchInput && searchContainer.classList.contains('active')) {
                setTimeout(() => searchInput.focus(), 100);
            }
        }
    }

    /**
     * Hide search container
     */
    hideSearchContainer() {
        const searchContainer = document.getElementById('searchContainer');
        if (searchContainer) {
            searchContainer.classList.remove('active');
            this.hideSearchResults();
        }
    }

    /**
     * Handle search input changes (for live search)
     */
    handleSearchInput(query) {
        const trimmedQuery = query.trim();
        
        if (trimmedQuery.length >= 2) {
            // Debounce search to avoid too many searches
            clearTimeout(this.searchTimeout);
            this.searchTimeout = setTimeout(() => {
                this.performLiveSearch(trimmedQuery);
            }, 300);
        } else {
            this.hideSearchResults();
        }
    }

    /**
     * Perform live search (shows results as user types)
     */
    performLiveSearch(query) {
        const results = this.search(query, 5); // Limit to 5 results for live search
        this.displaySearchResults(results, query, true);
    }

    /**
     * Perform full search
     */
    performSearch(query) {
        const trimmedQuery = query.trim();
        
        if (!trimmedQuery) {
            this.hideSearchResults();
            return;
        }

        this.addToSearchHistory(trimmedQuery);
        const results = this.search(trimmedQuery);
        this.displaySearchResults(results, trimmedQuery, false);
        this.lastSearchQuery = trimmedQuery;
    }

    /**
     * Main search function
     */
    search(query, limit = null) {
        if (!query || query.length < 2) {
            return [];
        }

        const searchTerms = this.extractWords(query);
        const results = new Map(); // Use Map to track scores

        // Search by reference (exact match gets highest priority)
        this.searchByReference(query, results);

        // Search by topic
        this.searchByTopic(query, results);

        // Search by words in text
        searchTerms.forEach(term => {
            this.searchByWord(term, results);
        });

        // Convert to array and sort by score
        const sortedResults = Array.from(results.entries())
            .sort((a, b) => b[1].score - a[1].score)
            .map(([index, data]) => ({
                ...this.searchIndex.verses[index],
                score: data.score,
                highlights: data.highlights
            }));

        return limit ? sortedResults.slice(0, limit) : sortedResults;
    }

    /**
     * Search by Bible reference
     */
    searchByReference(query, results) {
        const queryLower = query.toLowerCase();
        
        this.searchIndex.references.forEach((verseIndices, reference) => {
            if (reference.includes(queryLower)) {
                verseIndices.forEach(index => {
                    const currentScore = results.get(index)?.score || 0;
                    const bonus = reference === queryLower ? 100 : 50; // Exact match gets higher score
                    results.set(index, {
                        score: currentScore + bonus,
                        highlights: [...(results.get(index)?.highlights || []), 'reference']
                    });
                });
            }
        });
    }

    /**
     * Search by topic
     */
    searchByTopic(query, results) {
        const queryLower = query.toLowerCase();
        
        this.searchIndex.topics.forEach((verseIndices, topic) => {
            if (topic.includes(queryLower)) {
                verseIndices.forEach(index => {
                    const currentScore = results.get(index)?.score || 0;
                    results.set(index, {
                        score: currentScore + 30,
                        highlights: [...(results.get(index)?.highlights || []), 'topic']
                    });
                });
            }
        });
    }

    /**
     * Search by individual words
     */
    searchByWord(word, results) {
        if (this.searchIndex.words.has(word)) {
            const verseIndices = this.searchIndex.words.get(word);
            verseIndices.forEach(index => {
                const currentScore = results.get(index)?.score || 0;
                results.set(index, {
                    score: currentScore + 10,
                    highlights: [...(results.get(index)?.highlights || []), 'text']
                });
            });
        }

        // Also search for partial matches
        this.searchIndex.words.forEach((verseIndices, indexedWord) => {
            if (indexedWord.includes(word) && indexedWord !== word) {
                verseIndices.forEach(index => {
                    const currentScore = results.get(index)?.score || 0;
                    results.set(index, {
                        score: currentScore + 5,
                        highlights: [...(results.get(index)?.highlights || []), 'text']
                    });
                });
            }
        });
    }

    /**
     * Display search results
     */
    displaySearchResults(results, query, isLive = false) {
        const searchResults = document.getElementById('searchResults');
        if (!searchResults) return;

        searchResults.innerHTML = '';

        if (results.length === 0) {
            searchResults.innerHTML = `
                <div class="search-no-results">
                    <p>No results found for "${query}"</p>
                    <p class="text-muted">Try searching for:</p>
                    <ul>
                        <li>Bible references (e.g., "John 14:16")</li>
                        <li>Topics (e.g., "gifts", "fruit", "receiving")</li>
                        <li>Keywords from verses (e.g., "helper", "comforter")</li>
                    </ul>
                </div>
            `;
        } else {
            const resultsTitle = isLive ? 
                `Found ${results.length} results:` : 
                `Found ${results.length} results for "${query}":`;
            
            searchResults.innerHTML = `
                <div class="search-results-header">
                    <h4>${resultsTitle}</h4>
                </div>
                <div class="search-results-list">
                    ${results.map(result => this.renderSearchResult(result, query)).join('')}
                </div>
            `;
        }

        searchResults.classList.add('active');
    }

    /**
     * Render individual search result
     */
    renderSearchResult(result, query) {
        const highlightedText = this.highlightSearchTerms(result.text, query);
        const highlightedNotes = result.notes ? this.highlightSearchTerms(result.notes, query) : '';
        const isBookmarked = studyStorage.isVerseBookmarked(result.reference);

        return `
            <div class="search-result" data-reference="${result.reference}">
                <div class="search-result-header">
                    <h5 class="search-result-reference">${result.reference}</h5>
                    <div class="search-result-actions">
                        <button class="verse-bookmark ${isBookmarked ? 'bookmarked' : ''}" 
                                data-reference="${result.reference}" title="Bookmark verse">
                            <i class="fas fa-bookmark"></i>
                        </button>
                        <button class="verse-copy" data-reference="${result.reference}" title="Copy verse">
                            <i class="fas fa-copy"></i>
                        </button>
                        <button class="goto-verse" data-reference="${result.reference}" title="Go to verse">
                            <i class="fas fa-external-link-alt"></i>
                        </button>
                    </div>
                </div>
                <div class="search-result-content">
                    <p class="search-result-text">${highlightedText}</p>
                    ${highlightedNotes ? `<p class="search-result-notes">${highlightedNotes}</p>` : ''}
                    <p class="search-result-topic">Topic: ${result.topicLabel}</p>
                </div>
            </div>
        `;
    }

    /**
     * Highlight search terms in text
     */
    highlightSearchTerms(text, query) {
        if (!query) return text;
        
        const searchTerms = this.extractWords(query);
        let highlightedText = text;
        
        searchTerms.forEach(term => {
            const regex = new RegExp(`\\b(${term})\\b`, 'gi');
            highlightedText = highlightedText.replace(regex, '<mark>$1</mark>');
        });
        
        return highlightedText;
    }

    /**
     * Hide search results
     */
    hideSearchResults() {
        const searchResults = document.getElementById('searchResults');
        if (searchResults) {
            searchResults.classList.remove('active');
        }
    }

    /**
     * Show search suggestions
     */
    showSearchSuggestions() {
        const suggestions = this.getSearchSuggestions();
        // Implementation for showing suggestions dropdown
    }

    /**
     * Get search suggestions based on popular terms and history
     */
    getSearchSuggestions() {
        const popularTerms = [
            'Holy Spirit', 'gifts', 'fruit', 'receiving', 'John 14', 'Acts 2',
            '1 Corinthians 12', 'Galatians 5', 'helper', 'comforter', 'advocate',
            'blasphemy', 'grieve', 'quench', 'baptism', 'faith', 'prayer'
        ];

        return {
            popular: popularTerms,
            history: this.searchHistory.slice(0, 5),
            topics: Object.values(TOPIC_CATEGORIES)
        };
    }

    /**
     * Add search query to history
     */
    addToSearchHistory(query) {
        const trimmedQuery = query.trim();
        if (!trimmedQuery || trimmedQuery.length < 2) return;

        // Remove existing entry if present
        const index = this.searchHistory.indexOf(trimmedQuery);
        if (index > -1) {
            this.searchHistory.splice(index, 1);
        }

        // Add to beginning
        this.searchHistory.unshift(trimmedQuery);

        // Keep only last 20 searches
        this.searchHistory = this.searchHistory.slice(0, 20);

        this.saveSearchHistory();
    }

    /**
     * Load search history from localStorage
     */
    loadSearchHistory() {
        try {
            const stored = localStorage.getItem('holySpirit_searchHistory');
            return stored ? JSON.parse(stored) : [];
        } catch (error) {
            console.warn('Error loading search history:', error);
            return [];
        }
    }

    /**
     * Save search history to localStorage
     */
    saveSearchHistory() {
        try {
            localStorage.setItem('holySpirit_searchHistory', JSON.stringify(this.searchHistory));
        } catch (error) {
            console.error('Error saving search history:', error);
        }
    }

    /**
     * Clear search history
     */
    clearSearchHistory() {
        this.searchHistory = [];
        this.saveSearchHistory();
    }

    /**
     * Get search analytics
     */
    getSearchAnalytics() {
        return {
            totalSearches: this.searchHistory.length,
            recentSearches: this.searchHistory.slice(0, 10),
            lastSearch: this.lastSearchQuery
        };
    }
}

// Initialize search when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.studySearch = new StudySearch();
});

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = StudySearch;
}
