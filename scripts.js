    (function () {
        'use strict';

        var allPublications = [];
        var showAllPublications = false;

        function createIcon(className) {
            var icon = document.createElement('i');
            icon.className = className;
            return icon;
        }

        function appendAuthor(parent, author, isLast) {
            var text = author.name + (author.suffix || '');
            if (author.highlight) {
                var strong = document.createElement('strong');
                strong.textContent = text;
                parent.appendChild(strong);
            } else {
                parent.appendChild(document.createTextNode(text));
            }

            if (!isLast) {
                parent.appendChild(document.createTextNode(', '));
            }
        }

        function renderPublicationCard(publication) {
            var card = document.createElement('div');
            card.className = 'pub-card';

            var cover = document.createElement('div');
            cover.className = 'pub-cover';

            if (publication.cover.video && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                var video = document.createElement('video');
                video.muted = true;
                video.autoplay = true;
                video.loop = true;
                video.playsInline = true;
                video.poster = publication.cover.src;
                video.setAttribute('aria-label', publication.cover.alt || publication.title);
                video.src = publication.cover.video;
                cover.appendChild(video);
            } else {
                var picture = document.createElement('picture');
                if (publication.cover.webp) {
                    var source = document.createElement('source');
                    source.srcset = publication.cover.webp;
                    source.type = 'image/webp';
                    picture.appendChild(source);
                }

                var image = document.createElement('img');
                image.src = publication.cover.src;
                image.alt = publication.cover.alt || publication.title;
                image.loading = 'lazy';
                image.decoding = 'async';
                picture.appendChild(image);
                cover.appendChild(picture);
            }

            var info = document.createElement('div');
            info.className = 'pub-info';

            var title = document.createElement('div');
            title.className = 'pub-title';
            if (publication.venueTag) {
                var tag = document.createElement('span');
                tag.className = 'pub-venue-tag';
                tag.textContent = publication.venueTag;
                title.appendChild(tag);
            }
            title.appendChild(document.createTextNode(publication.title));

            var links = document.createElement('div');
            links.className = 'pub-links';
            publication.links.forEach(function (item) {
                var link = document.createElement('a');
                link.href = item.href;
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                link.appendChild(createIcon(item.icon));
                link.appendChild(document.createTextNode(item.label));
                links.appendChild(link);
            });

            var authors = document.createElement('div');
            authors.className = 'pub-meta-row';
            authors.appendChild(createIcon('fas fa-user'));

            var authorText = document.createElement('span');
            publication.authors.forEach(function (author, index) {
                appendAuthor(authorText, author, index === publication.authors.length - 1);
            });
            authors.appendChild(authorText);

            info.appendChild(title);
            info.appendChild(links);
            info.appendChild(authors);

            if (publication.note) {
                var note = document.createElement('div');
                note.className = 'pub-meta-row pub-note';

                var emphasis = document.createElement('em');
                emphasis.textContent = publication.note;
                note.appendChild(emphasis);
                info.appendChild(note);
            }

            card.appendChild(cover);
            card.appendChild(info);
            return card;
        }

        function getVisiblePublications() {
            if (showAllPublications) return allPublications;
            return allPublications.filter(function (publication) {
                return publication.selected !== false;
            });
        }

        function updatePublicationToggle() {
            var toggle = document.getElementById('publicationToggle');
            if (!toggle) return;

            var hasHiddenPublications = allPublications.some(function (publication) {
                return publication.selected === false;
            });

            toggle.hidden = !hasHiddenPublications;
            toggle.textContent = showAllPublications ? 'Show selected' : 'Show all';
            toggle.setAttribute('aria-pressed', String(showAllPublications));
        }

        function renderPublications() {
            var container = document.getElementById('publicationsList');
            if (!container) return;

            var fragment = document.createDocumentFragment();
            var currentYear = '';
            var publications = getVisiblePublications();

            publications.forEach(function (publication) {
                if (publication.year !== currentYear) {
                    var year = document.createElement('div');
                    year.className = 'pub-year';
                    year.textContent = publication.year;
                    fragment.appendChild(year);
                    currentYear = publication.year;
                }

                fragment.appendChild(renderPublicationCard(publication));
            });

            container.replaceChildren(fragment);
            updatePublicationToggle();
        }

        function setupPublicationToggle() {
            var toggle = document.getElementById('publicationToggle');
            if (!toggle) return;

            toggle.addEventListener('click', function () {
                showAllPublications = !showAllPublications;
                renderPublications();
            });
        }

        function loadPublications() {
            fetch('publications.json')
                .then(function (response) {
                    if (!response.ok) throw new Error('Unable to load publications.json');
                    return response.json();
                })
                .then(function (publications) {
                    allPublications = publications;
                    renderPublications();
                })
                .catch(function () {
                    var container = document.getElementById('publicationsList');
                    if (container) {
                        container.textContent = 'Publications are temporarily unavailable.';
                    }
                });
        }

        setupPublicationToggle();
        loadPublications();

        function setupNewsScrollbar() {
            var list = document.getElementById('newsList');
            var track = document.getElementById('newsScrollbar');
            var thumb = document.getElementById('newsScrollbarThumb');
            if (!list || !track || !thumb) return;

            var dragging = false;
            var dragStartY = 0;
            var dragStartScrollTop = 0;

            function getTrackTravel() {
                return track.clientHeight - thumb.offsetHeight;
            }

            function updateThumb() {
                var overflow = list.scrollHeight - list.clientHeight;
                if (overflow <= 0) {
                    track.classList.add('is-hidden');
                    return;
                }

                track.classList.remove('is-hidden');
                var thumbHeight = Math.max(30, Math.round(track.clientHeight * list.clientHeight / list.scrollHeight));
                thumb.style.height = thumbHeight + 'px';

                var travel = getTrackTravel();
                var top = travel > 0 ? list.scrollTop / overflow * travel : 0;
                thumb.style.transform = 'translateY(' + top + 'px)';
            }

            list.addEventListener('scroll', updateThumb, { passive: true });
            window.addEventListener('resize', updateThumb);

            thumb.addEventListener('pointerdown', function (event) {
                dragging = true;
                dragStartY = event.clientY;
                dragStartScrollTop = list.scrollTop;
                thumb.classList.add('dragging');
                thumb.setPointerCapture(event.pointerId);
                event.preventDefault();
            });

            thumb.addEventListener('pointermove', function (event) {
                if (!dragging) return;

                var overflow = list.scrollHeight - list.clientHeight;
                var travel = getTrackTravel();
                if (travel <= 0 || overflow <= 0) return;

                var delta = event.clientY - dragStartY;
                list.scrollTop = dragStartScrollTop + delta / travel * overflow;
            });

            function stopDragging(event) {
                if (!dragging) return;
                dragging = false;
                thumb.classList.remove('dragging');
                if (event && thumb.hasPointerCapture(event.pointerId)) {
                    thumb.releasePointerCapture(event.pointerId);
                }
            }

            thumb.addEventListener('pointerup', stopDragging);
            thumb.addEventListener('pointercancel', stopDragging);
            updateThumb();
        }

        setupNewsScrollbar();

        // MapMyVisitors measures its parent only once, even on rotation.
        var visitorMap = document.querySelector('.visitor-map');
        if (visitorMap) {
            new ResizeObserver(function (entries) {
                visitorMap.style.setProperty('--map-scale', entries[0].contentRect.width / 420);
            }).observe(visitorMap);
        }

        var heroBg = document.getElementById('heroBg');
        var hero = document.getElementById('home');
        var heroContent = hero.querySelector('.hero-content');
        var ticking = false;

        function onScroll() {
            if (!ticking) {
                window.requestAnimationFrame(function () {
                    var scrolled = window.pageYOffset;

                    /* The ridge follows the page while the card recedes behind it. */
                    hero.style.setProperty('--card-offset', Math.min(280, Math.max(0, scrolled * .78)) + 'px');
                    hero.style.setProperty('--card-visibility', scrolled >= 290 ? 'hidden' : 'visible');
                    hero.style.setProperty('--card-opacity', Math.min(1, Math.max(0, (290 - scrolled) / 170)));
                    heroBg.style.setProperty('--drift', Math.min(32, Math.max(0, scrolled * .14)) + 'px');

                    /* navbar solid on scroll */
                    var navbar = document.getElementById('navbar');
                    if (scrolled > 60) {
                        navbar.classList.add('scrolled');
                    } else {
                        navbar.classList.remove('scrolled');
                    }

                    /* active nav link */
                    var sections = document.querySelectorAll('section[id]');
                    var navLinks = document.querySelectorAll('.nav-links a[href^="#"]');
                    var current  = '';
                    for (var i = 0; i < sections.length; i++) {
                        if (scrolled >= sections[i].offsetTop - 120) {
                            current = sections[i].getAttribute('id');
                        }
                    }
                    for (var j = 0; j < navLinks.length; j++) {
                        navLinks[j].classList.remove('active');
                        if (navLinks[j].getAttribute('href') === '#' + current) {
                            navLinks[j].classList.add('active');
                        }
                    }
                    ticking = false;
                });
                ticking = true;
            }
        }
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();


        /* --- Background expand --- */
        var compactPhoto = window.matchMedia('(max-width: 768px), (hover: none) and (pointer: coarse)');
        function syncPhotoControl() {
            if (compactPhoto.matches && hero.classList.contains('expanded')) setPhotoExpanded(false);
            heroBg.disabled = compactPhoto.matches;
            heroBg.setAttribute('aria-hidden', String(compactPhoto.matches));
        }
        compactPhoto.addEventListener('change', syncPhotoControl);
        syncPhotoControl();
        function setPhotoExpanded(expanded) {
            hero.classList.toggle('expanded', expanded);
            heroContent.inert = expanded;
            document.getElementById('navbar').inert = expanded;
            heroBg.setAttribute('aria-expanded', String(expanded));
            heroBg.setAttribute('aria-label', expanded ? 'Close photo' : 'View full mountain photo');
            if (expanded) {
                heroBg.focus({preventScroll: true});
                var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' });
            }
        }
        heroBg.addEventListener('click', function () {
            setPhotoExpanded(!hero.classList.contains('expanded'));
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Tab' && hero.classList.contains('expanded')) {
                e.preventDefault();
                heroBg.focus();
            }
            if (e.key === 'Escape' && hero.classList.contains('expanded')) {
                setPhotoExpanded(false);
            }
        });

        /* --- Mobile nav toggle --- */
        var navToggle  = document.getElementById('navToggle');
        var navLinksEl = document.getElementById('navLinks');

        function openMobileNav() {
            navLinksEl.classList.add('open');
            navToggle.classList.add('active');
        }

        function closeMobileNav() {
            navLinksEl.classList.remove('open');
            navToggle.classList.remove('active');
        }

        navToggle.addEventListener('click', function (e) {
            e.stopPropagation();
            if (navLinksEl.classList.contains('open')) {
                closeMobileNav();
            } else {
                openMobileNav();
            }
        });

        /* Close on link tap */
        navLinksEl.querySelectorAll('a').forEach(function (link) {
            link.addEventListener('click', function () {
                closeMobileNav();
            });
        });

        /* Close on tap outside */
        document.addEventListener('click', function (e) {
            if (navLinksEl.classList.contains('open') &&
                !navLinksEl.contains(e.target) &&
                !navToggle.contains(e.target)) {
                closeMobileNav();
            }
        });

        /* Close on Escape key */
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && navLinksEl.classList.contains('open')) {
                closeMobileNav();
            }
        });
    })();
