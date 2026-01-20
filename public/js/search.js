/**
 * Document search functionality for file2site
 * Highlights search terms and provides keyboard shortcuts
 */
(function() {
  'use strict';

  const searchInput = document.getElementById('doc-search');
  const searchClear = document.getElementById('search-clear');
  const mainContent = document.querySelector('.doc-content');
  
  if (!searchInput || !mainContent) return;

  let searchTimeout;
  const MIN_SEARCH_LENGTH = 2;
  
  /**
   * Remove all search highlights from the document
   */
  function removeHighlights() {
    mainContent.querySelectorAll('.search-highlight').forEach(el => {
      const text = el.textContent;
      const textNode = document.createTextNode(text);
      el.parentNode.replaceChild(textNode, el);
    });
    // Normalize text nodes
    mainContent.normalize();
  }
  
  /**
   * Highlight all occurrences of the search text
   * @param {string} text - The text to search for
   * @returns {number} The number of matches found
   */
  function highlightText(text) {
    if (!text || text.length < MIN_SEARCH_LENGTH) {
      removeHighlights();
      return 0;
    }
    
    removeHighlights();
    let matchCount = 0;
    
    // Escape special regex characters
    const specialChars = ['.', '*', '+', '?', '^', '$', '{', '}', '(', ')', '|', '[', ']', '\\'];
    let escapedText = text;
    specialChars.forEach(char => {
      escapedText = escapedText.split(char).join('\\' + char);
    });
    
    const searchRegex = new RegExp('(' + escapedText + ')', 'gi');
    
    const walker = document.createTreeWalker(
      mainContent,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: function(node) {
          // Skip script, style, and already highlighted elements
          if (node.parentElement.tagName === 'SCRIPT' || 
              node.parentElement.tagName === 'STYLE' ||
              node.parentElement.classList.contains('search-highlight') ||
              node.parentElement.closest('.site-footer, .breadcrumbs, .copy-code-button')) {
            return NodeFilter.FILTER_REJECT;
          }
          return searchRegex.test(node.textContent) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
        }
      }
    );
    
    const nodesToReplace = [];
    let currentNode;
    while (currentNode = walker.nextNode()) {
      nodesToReplace.push(currentNode);
    }
    
    nodesToReplace.forEach(node => {
      const parent = node.parentNode;
      const content = node.textContent;
      const fragment = document.createDocumentFragment();
      let lastIndex = 0;
      
      content.replace(searchRegex, function(match, p1, offset) {
        // Add text before match
        if (offset > lastIndex) {
          fragment.appendChild(document.createTextNode(content.slice(lastIndex, offset)));
        }
        
        // Add highlighted match
        const mark = document.createElement('mark');
        mark.className = 'search-highlight';
        mark.textContent = match;
        fragment.appendChild(mark);
        
        matchCount++;
        lastIndex = offset + match.length;
      });
      
      // Add remaining text
      if (lastIndex < content.length) {
        fragment.appendChild(document.createTextNode(content.slice(lastIndex)));
      }
      
      parent.replaceChild(fragment, node);
    });
    
    // Scroll to first match
    if (matchCount > 0) {
      const firstMatch = mainContent.querySelector('.search-highlight');
      if (firstMatch) {
        firstMatch.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
    
    return matchCount;
  }
  
  // Handle search input
  searchInput.addEventListener('input', function(e) {
    const query = e.target.value.trim();
    
    // Show/hide clear button
    if (searchClear) {
      searchClear.style.display = query ? 'flex' : 'none';
    }
    
    // Debounce search
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(function() {
      const matches = highlightText(query);
      
      // Update search input border color based on results
      if (query.length >= MIN_SEARCH_LENGTH) {
        if (matches > 0) {
          searchInput.style.borderColor = 'var(--color-success)';
        } else {
          searchInput.style.borderColor = 'var(--color-warning)';
        }
      } else {
        searchInput.style.borderColor = '';
      }
    }, 300);
  });
  
  // Clear search
  if (searchClear) {
    searchClear.addEventListener('click', function() {
      searchInput.value = '';
      searchInput.style.borderColor = '';
      searchClear.style.display = 'none';
      removeHighlights();
      searchInput.focus();
    });
  }
  
  // Keyboard shortcuts
  document.addEventListener('keydown', function(e) {
    // Ctrl+K or Cmd+K to focus search
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      searchInput.focus();
    }
    
    // Escape to clear search
    if (e.key === 'Escape' && document.activeElement === searchInput) {
      searchInput.value = '';
      searchInput.style.borderColor = '';
      if (searchClear) searchClear.style.display = 'none';
      removeHighlights();
      searchInput.blur();
    }
  });
})();
