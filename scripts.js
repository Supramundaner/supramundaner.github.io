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

        // Fetch covers shortly before they enter view. Only animate visible videos.
        var nearby = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                var media = entry.target;
                nearby.unobserve(media);
                if (media.tagName === 'VIDEO') {
                    media.src = media.dataset.src;
                    playback.observe(media);
                } else {
                    var source = media.parentNode.querySelector('source');
                    if (source) source.srcset = source.dataset.srcset;
                    media.src = media.dataset.src;
                }
            });
        }, { rootMargin: '100px 0px' });
        var playback = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                var video = entry.target;
                if (entry.isIntersecting) video.play().catch(function () { /* Keep poster if autoplay is blocked. */ });
                else video.pause();
            });
        });

        function renderPublicationCard(publication) {
            var card = document.createElement('div');
            card.className = 'pub-card';

            var cover = document.createElement('div');
            cover.className = 'pub-cover';

            if (publication.cover.video && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                var video = document.createElement('video');
                video.muted = true;
                video.preload = 'auto';
                video.loop = true;
                video.playsInline = true;
                video.poster = publication.cover.src;
                video.setAttribute('aria-label', publication.cover.alt || publication.title);
                video.dataset.src = publication.cover.video;
                nearby.observe(video);
                cover.appendChild(video);
            } else {
                var picture = document.createElement('picture');
                if (publication.cover.webp) {
                    var source = document.createElement('source');
                    source.dataset.srcset = publication.cover.srcset || publication.cover.webp;
                    if (publication.cover.srcset) source.sizes = '(max-width: 768px) calc(100vw - 2rem), 260px';
                    source.type = 'image/webp';
                    picture.appendChild(source);
                }

                var image = document.createElement('img');
                image.dataset.src = publication.cover.src;
                image.alt = publication.cover.alt || publication.title;
                image.loading = 'lazy';
                image.decoding = 'async';
                picture.appendChild(image);
                cover.appendChild(picture);
                nearby.observe(image);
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

        function updatePublicationToggle() {
            var toggle = document.getElementById('publicationToggle');
            if (!toggle) return;

            var hasHiddenPublications = allPublications.some(function (publication) {
                return publication.selected === false;
            });

            document.getElementById('publicationsList').classList.toggle('selected-only', !showAllPublications);
            toggle.hidden = !hasHiddenPublications;
            toggle.textContent = showAllPublications ? 'Show selected' : 'Show all';
            toggle.setAttribute('aria-pressed', String(showAllPublications));
        }

        function renderPublications() {
            var container = document.getElementById('publicationsList');
            if (!container) return;

            nearby.disconnect();
            playback.disconnect();
            var fragment = document.createDocumentFragment();
            var currentYear = '';
            var year;

            allPublications.forEach(function (publication) {
                if (publication.year !== currentYear) {
                    year = document.createElement('div');
                    year.className = 'pub-year extra-publication';
                    year.textContent = publication.year;
                    fragment.appendChild(year);
                    currentYear = publication.year;
                }

                var card = renderPublicationCard(publication);
                if (publication.selected === false) card.classList.add('extra-publication');
                else year.classList.remove('extra-publication');
                fragment.appendChild(card);
            });

            container.replaceChildren(fragment);
            updatePublicationToggle();
        }

        function setupPublicationToggle() {
            var toggle = document.getElementById('publicationToggle');
            if (!toggle) return;

            toggle.addEventListener('click', function () {
                showAllPublications = !showAllPublications;
                updatePublicationToggle();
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
        var navbar = document.getElementById('navbar');
        var sections = document.querySelectorAll('section[id]');
        var navLinks = document.querySelectorAll('.nav-links a[href^="#"]');
        var activeSection;
        var lastOffset;

        function onScroll() {
            if (!ticking) {
                window.requestAnimationFrame(function () {
                    var scrolled = window.pageYOffset;

                    // Read layout before updating styles, then skip unchanged states.
                    var current = '';
                    for (var i = 0; i < sections.length; i++) {
                        if (scrolled >= sections[i].offsetTop - 120) current = sections[i].id;
                    }
                    if (activeSection !== current) {
                        activeSection = current;
                        navLinks.forEach(function (link) {
                            link.classList.toggle('active', link.hash === '#' + current);
                        });
                    }
                    navbar.classList.toggle('scrolled', scrolled > 60);
                    var offset = Math.min(360, Math.max(0, scrolled));
                    if (lastOffset !== offset) {
                        lastOffset = offset;
                        hero.style.setProperty('--card-offset', Math.min(280, offset * .78) + 'px');
                        hero.style.setProperty('--card-visibility', offset >= 290 ? 'hidden' : 'visible');
                        hero.style.setProperty('--card-opacity', Math.min(1, Math.max(0, (290 - offset) / 170)));
                        heroBg.style.setProperty('--drift', Math.min(32, offset * .14) + 'px');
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
        // The original photograph is only needed for desktop zoom.
        var photo;
        function preparePhoto() {
            if (compactPhoto.matches || photo) return;
            photo = new Image();
            photo.onload = function () {
                heroBg.classList.add('photo-ready');
                if (heroBg.classList.contains('photo-pending')) setPhotoExpanded(true);
            };
            photo.onerror = function () {
                photo = null;
                heroBg.classList.remove('photo-pending');
            };
            photo.src = 'assets/bg.jpg';
        }
        function cancelPhotoRequest() {
            if (heroBg.classList.contains('photo-pending')) heroBg.classList.remove('photo-pending');
        }
        compactPhoto.addEventListener('change', cancelPhotoRequest);
        window.addEventListener('scroll', cancelPhotoRequest, { passive: true });
        heroBg.addEventListener('focus', preparePhoto);
        heroBg.addEventListener('pointerdown', preparePhoto);
        heroBg.querySelector('.photo-control').addEventListener('pointerenter', preparePhoto);
        function setPhotoExpanded(expanded) {
            if (expanded && !heroBg.classList.contains('photo-ready')) {
                preparePhoto();
                heroBg.classList.toggle('photo-pending');
                return;
            }
            cancelPhotoRequest();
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
            if (e.key === 'Escape') cancelPhotoRequest();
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
