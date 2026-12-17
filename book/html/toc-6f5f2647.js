// Populate the sidebar
//
// This is a script, and not included directly in the page, to control the total size of the book.
// The TOC contains an entry for each page, so if each page includes a copy of the TOC,
// the total size of the page becomes O(n**2).
class MDBookSidebarScrollbox extends HTMLElement {
    constructor() {
        super();
    }
    connectedCallback() {
        this.innerHTML = '<ol class="chapter"><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="01_tool-chains.html"><strong aria-hidden="true">1.</strong> Tool Chains</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="02_project-configuration-and-hardware-platforms.html"><strong aria-hidden="true">2.</strong> Project Configuration and Hardware Platforms</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="03_embedded-software-development.html"><strong aria-hidden="true">3.</strong> Embedded Software Development</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="04_debugging-rust-code.html"><strong aria-hidden="true">4.</strong> Debugging Rust Code</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="05_mixing-rust-with-c.html"><strong aria-hidden="true">5.</strong> Mixing Rust with C</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="06_memory-management.html"><strong aria-hidden="true">6.</strong> Memory Management</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="07_bringing-a-baremetal-system-to-life.html"><strong aria-hidden="true">7.</strong> Bringing a Baremetal System to Life</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="08_rust-compiler-and-linker-optimisations.html"><strong aria-hidden="true">8.</strong> Rust Compiler and Linker Optimisations</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="09_concurrency-and-executors.html"><strong aria-hidden="true">9.</strong> Concurrency and Executors</a></span></li><li class="chapter-item expanded "><span class="chapter-link-wrapper"><a href="10_async-await-paradigm.html"><strong aria-hidden="true">10.</strong> Async and Await Paradigm</a></span></li></ol>';
        // Set the current, active page, and reveal it if it's hidden
        let current_page = document.location.href.toString().split('#')[0].split('?')[0];
        if (current_page.endsWith('/')) {
            current_page += 'index.html';
        }
        const links = Array.prototype.slice.call(this.querySelectorAll('a'));
        const l = links.length;
        for (let i = 0; i < l; ++i) {
            const link = links[i];
            const href = link.getAttribute('href');
            if (href && !href.startsWith('#') && !/^(?:[a-z+]+:)?\/\//.test(href)) {
                link.href = path_to_root + href;
            }
            // The 'index' page is supposed to alias the first chapter in the book.
            // Check both with and without the '.html' suffix to be robust against pretty URLs
            if (link.href.replace(/\.html$/, '') === current_page.replace(/\.html$/, '')
                || i === 0
                && path_to_root === ''
                && current_page.endsWith('/index.html')) {
                link.classList.add('active');
                let parent = link.parentElement;
                while (parent) {
                    if (parent.tagName === 'LI' && parent.classList.contains('chapter-item')) {
                        parent.classList.add('expanded');
                    }
                    parent = parent.parentElement;
                }
            }
        }
        // Track and set sidebar scroll position
        this.addEventListener('click', e => {
            if (e.target.tagName === 'A') {
                const clientRect = e.target.getBoundingClientRect();
                const sidebarRect = this.getBoundingClientRect();
                sessionStorage.setItem('sidebar-scroll-offset', clientRect.top - sidebarRect.top);
            }
        }, { passive: true });
        const sidebarScrollOffset = sessionStorage.getItem('sidebar-scroll-offset');
        sessionStorage.removeItem('sidebar-scroll-offset');
        if (sidebarScrollOffset !== null) {
            // preserve sidebar scroll position when navigating via links within sidebar
            const activeSection = this.querySelector('.active');
            if (activeSection) {
                const clientRect = activeSection.getBoundingClientRect();
                const sidebarRect = this.getBoundingClientRect();
                const currentOffset = clientRect.top - sidebarRect.top;
                this.scrollTop += currentOffset - parseFloat(sidebarScrollOffset);
            }
        } else {
            // scroll sidebar to current active section when navigating via
            // 'next/previous chapter' buttons
            const activeSection = document.querySelector('#mdbook-sidebar .active');
            if (activeSection) {
                activeSection.scrollIntoView({ block: 'center' });
            }
        }
        // Toggle buttons
        const sidebarAnchorToggles = document.querySelectorAll('.chapter-fold-toggle');
        function toggleSection(ev) {
            ev.currentTarget.parentElement.parentElement.classList.toggle('expanded');
        }
        Array.from(sidebarAnchorToggles).forEach(el => {
            el.addEventListener('click', toggleSection);
        });
    }
}
window.customElements.define('mdbook-sidebar-scrollbox', MDBookSidebarScrollbox);

