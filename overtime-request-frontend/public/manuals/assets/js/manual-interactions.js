/**
 * Time Management System - Role-Based Manuals
 * Interactive Features JavaScript
 */

(function() {
    'use strict';

    // ========================================
    // DOM Ready
    // ========================================
    document.addEventListener('DOMContentLoaded', function() {
        initTableOfContents();
        initCollapsibleSections();
        initProgressBar();
        initBackToTop();
        initSearch();
        initMobileMenu();
        initSmoothScroll();
        initActiveSection();
    });

    // ========================================
    // Table of Contents Generation
    // ========================================
    function initTableOfContents() {
        const tocContainer = document.querySelector('.toc-list');
        const content = document.querySelector('.manual-content');

        if (!tocContainer || !content) return;

        const headings = content.querySelectorAll('h2, h3');
        let tocHTML = '';
        let currentH2 = null;

        headings.forEach((heading, index) => {
            // Generate ID if not exists
            if (!heading.id) {
                heading.id = 'section-' + index;
            }

            if (heading.tagName === 'H2') {
                if (currentH2) {
                    tocHTML += '</ul></li>';
                }
                tocHTML += `
                    <li class="toc-item">
                        <a href="#${heading.id}" class="toc-link">${heading.textContent}</a>
                        <ul class="toc-sublist">
                `;
                currentH2 = heading;
            } else if (heading.tagName === 'H3' && currentH2) {
                tocHTML += `
                    <li class="toc-item">
                        <a href="#${heading.id}" class="toc-link">${heading.textContent}</a>
                    </li>
                `;
            }
        });

        if (currentH2) {
            tocHTML += '</ul></li>';
        }

        tocContainer.innerHTML = tocHTML;
    }

    // ========================================
    // Collapsible Sections
    // ========================================
    function initCollapsibleSections() {
        const collapsibles = document.querySelectorAll('.collapsible-header');

        collapsibles.forEach(header => {
            header.addEventListener('click', function() {
                const parent = this.parentElement;
                parent.classList.toggle('collapsed');
            });
        });
    }

    // ========================================
    // Reading Progress Bar
    // ========================================
    function initProgressBar() {
        const progressBar = document.querySelector('.progress-bar');
        if (!progressBar) return;

        window.addEventListener('scroll', function() {
            const windowHeight = window.innerHeight;
            const documentHeight = document.documentElement.scrollHeight - windowHeight;
            const scrollTop = window.scrollY;
            const progress = (scrollTop / documentHeight) * 100;
            progressBar.style.width = progress + '%';
        });
    }

    // ========================================
    // Back to Top Button
    // ========================================
    function initBackToTop() {
        const button = document.querySelector('.back-to-top');
        if (!button) return;

        window.addEventListener('scroll', function() {
            if (window.scrollY > 300) {
                button.classList.add('visible');
            } else {
                button.classList.remove('visible');
            }
        });

        button.addEventListener('click', function() {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }

    // ========================================
    // In-Page Search
    // ========================================
    function initSearch() {
        const searchInput = document.querySelector('.search-input');
        if (!searchInput) return;

        let searchTimeout;

        searchInput.addEventListener('input', function() {
            clearTimeout(searchTimeout);
            const query = this.value.trim().toLowerCase();

            searchTimeout = setTimeout(function() {
                clearHighlights();
                if (query.length >= 2) {
                    highlightMatches(query);
                }
            }, 300);
        });

        searchInput.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') {
                this.value = '';
                clearHighlights();
            }
        });
    }

    function clearHighlights() {
        const highlights = document.querySelectorAll('.search-highlight');
        highlights.forEach(el => {
            const parent = el.parentNode;
            parent.replaceChild(document.createTextNode(el.textContent), el);
            parent.normalize();
        });
    }

    function highlightMatches(query) {
        const content = document.querySelector('.manual-content');
        if (!content) return;

        const walker = document.createTreeWalker(
            content,
            NodeFilter.SHOW_TEXT,
            null,
            false
        );

        const textNodes = [];
        let node;
        while (node = walker.nextNode()) {
            if (node.textContent.toLowerCase().includes(query)) {
                textNodes.push(node);
            }
        }

        textNodes.forEach(textNode => {
            const text = textNode.textContent;
            const regex = new RegExp(`(${escapeRegex(query)})`, 'gi');
            const parts = text.split(regex);

            if (parts.length > 1) {
                const fragment = document.createDocumentFragment();
                parts.forEach(part => {
                    if (part.toLowerCase() === query) {
                        const span = document.createElement('span');
                        span.className = 'search-highlight';
                        span.textContent = part;
                        fragment.appendChild(span);
                    } else {
                        fragment.appendChild(document.createTextNode(part));
                    }
                });
                textNode.parentNode.replaceChild(fragment, textNode);
            }
        });

        // Scroll to first match
        const firstMatch = document.querySelector('.search-highlight');
        if (firstMatch) {
            firstMatch.scrollIntoView({
                behavior: 'smooth',
                block: 'center'
            });
        }
    }

    function escapeRegex(string) {
        return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    // ========================================
    // Mobile Menu Toggle
    // ========================================
    function initMobileMenu() {
        const menuToggle = document.querySelector('.menu-toggle');
        const toc = document.querySelector('.table-of-contents');

        if (!menuToggle || !toc) return;

        menuToggle.addEventListener('click', function() {
            toc.classList.toggle('open');
        });

        // Close menu when clicking a link
        toc.querySelectorAll('.toc-link').forEach(link => {
            link.addEventListener('click', function() {
                if (window.innerWidth <= 1024) {
                    toc.classList.remove('open');
                }
            });
        });

        // Close menu when clicking outside
        document.addEventListener('click', function(e) {
            if (window.innerWidth <= 1024 &&
                !toc.contains(e.target) &&
                !menuToggle.contains(e.target)) {
                toc.classList.remove('open');
            }
        });
    }

    // ========================================
    // Smooth Scroll for Anchor Links
    // ========================================
    function initSmoothScroll() {
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function(e) {
                e.preventDefault();
                const targetId = this.getAttribute('href').substring(1);
                const targetElement = document.getElementById(targetId);

                if (targetElement) {
                    const headerOffset = 90;
                    const elementPosition = targetElement.getBoundingClientRect().top;
                    const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

                    window.scrollTo({
                        top: offsetPosition,
                        behavior: 'smooth'
                    });
                }
            });
        });
    }

    // ========================================
    // Active Section Highlighting in TOC
    // ========================================
    function initActiveSection() {
        const tocLinks = document.querySelectorAll('.toc-link');
        const sections = [];

        tocLinks.forEach(link => {
            const href = link.getAttribute('href');
            if (href && href.startsWith('#')) {
                const section = document.getElementById(href.substring(1));
                if (section) {
                    sections.push({ link, section });
                }
            }
        });

        if (sections.length === 0) return;

        function updateActiveSection() {
            const scrollPosition = window.scrollY + 100;

            let currentSection = sections[0];
            sections.forEach(({ link, section }) => {
                if (section.offsetTop <= scrollPosition) {
                    currentSection = { link, section };
                }
            });

            tocLinks.forEach(link => link.classList.remove('active'));
            if (currentSection) {
                currentSection.link.classList.add('active');
            }
        }

        window.addEventListener('scroll', throttle(updateActiveSection, 100));
        updateActiveSection();
    }

    // ========================================
    // Utility: Throttle Function
    // ========================================
    function throttle(func, limit) {
        let inThrottle;
        return function() {
            const args = arguments;
            const context = this;
            if (!inThrottle) {
                func.apply(context, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }

    // ========================================
    // Screenshot Lightbox (Optional)
    // ========================================
    window.openLightbox = function(img) {
        const lightbox = document.createElement('div');
        lightbox.className = 'lightbox';
        lightbox.innerHTML = `
            <div class="lightbox-backdrop" onclick="closeLightbox()"></div>
            <div class="lightbox-content">
                <img src="${img.src}" alt="${img.alt}">
                <button class="lightbox-close" onclick="closeLightbox()">&times;</button>
            </div>
        `;
        document.body.appendChild(lightbox);
        document.body.style.overflow = 'hidden';
    };

    window.closeLightbox = function() {
        const lightbox = document.querySelector('.lightbox');
        if (lightbox) {
            lightbox.remove();
            document.body.style.overflow = '';
        }
    };

    // Close lightbox on escape key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            closeLightbox();
        }
    });

})();
