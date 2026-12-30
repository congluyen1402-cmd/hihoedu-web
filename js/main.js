document.addEventListener('DOMContentLoaded', () => {

    // 1. Dropdown Menu Logic
    const categoryBtn = document.getElementById('categoryBtn');
    const categoryMenu = document.getElementById('categoryMenu');

    if (categoryBtn && categoryMenu) {
        // Toggle on click
        categoryBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            categoryMenu.classList.toggle('dropdown-open');
        });

        // Close when clicking outside
        document.addEventListener('click', (e) => {
            if (!categoryBtn.contains(e.target) && !categoryMenu.contains(e.target)) {
                categoryMenu.classList.remove('dropdown-open');
            }
        });

        // Ensure menu stays open if hovered on desktop
        const dropdownParent = categoryBtn.parentElement;
        dropdownParent.addEventListener('mouseenter', () => {
            if (window.innerWidth >= 768) {
                categoryMenu.classList.add('dropdown-open');
            }
        });
        dropdownParent.addEventListener('mouseleave', () => {
            if (window.innerWidth >= 768) {
                categoryMenu.classList.remove('dropdown-open');
            }
        });
    }

    // 1.5 Menu di động (nút 3 gạch)
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const mobileMenu = document.getElementById('mobileMenu');
    const mobileMenuContent = document.getElementById('mobileMenuContent');
    const closeMenuBtn = document.getElementById('closeMenuBtn');

    const toggleMobileMenu = (open) => {
        if (!mobileMenu || !mobileMenuContent) return;
        mobileMenu.classList.toggle('opacity-0', !open);
        mobileMenu.classList.toggle('pointer-events-none', !open);
        mobileMenuContent.classList.toggle('-translate-x-full', !open);
        document.body.style.overflow = open ? 'hidden' : '';
    };

    if (mobileMenuBtn && mobileMenu) {
        // Header có backdrop-filter nên phần tử "fixed" bên trong bị bó theo header;
        // đưa menu ra body để phủ kín màn hình.
        document.body.appendChild(mobileMenu);
        mobileMenuBtn.addEventListener('click', () => toggleMobileMenu(true));
        if (closeMenuBtn) closeMenuBtn.addEventListener('click', () => toggleMobileMenu(false));
        mobileMenu.addEventListener('click', (e) => {
            if (e.target === mobileMenu || e.target.closest('a')) toggleMobileMenu(false);
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') toggleMobileMenu(false);
        });
    }

    // 3. Catalog tĩnh allowlist (data/courses.json) — không chứa link Drive,
    // không gọi API bảng tính công khai. Cập nhật bằng tools/sync_catalog.py.
    const courseList = document.getElementById('courseList');
    const courseLoading = document.getElementById('courseLoading');
    const CATALOG_URL = 'data/courses.json?v=20261212';

    if (true) {

        let allCourses = []; // Biến lưu toàn bộ khóa học để lọc
        let filteredCourses = []; // Danh sách khóa học đang hiển thị
        let currentPage = 1;
        const itemsPerPage = 12;

        const FALLBACK_IMG = 'images/khoa-hoc-mac-dinh.svg';

        // Nhãn trên menu -> từ khóa thật trong cột danh mục của bảng dữ liệu.
        const CATEGORY_ALIASES = {
            'ui/ux design': ['ui/ux'],
            'thiết kế - video': ['thiết kế', 'biên tập video', 'quay dựng video'],
            'lập trình - cntt': ['lập trình', 'công nghệ thông tin', 'cntt', 'web development', 'phân tích dữ liệu', 'an ninh mạng'],
            'phát triển cá nhân': ['kỹ năng mềm']
        };
        // Các mục là tên công cụ: bảng dữ liệu không có danh mục riêng nên tìm theo tên khóa.
        const NAME_KEYWORDS = {
            'photoshop': ['photoshop'],
            'illustrator': ['illustrator'],
            'premiere': ['premiere'],
            'chatgpt': ['chatgpt'],
            'midjourney': ['midjourney'],
            'excel': ['excel'],
            'powerpoint': ['powerpoint'],
            'tin học văn phòng': ['excel', 'powerpoint', 'tin học văn phòng']
        };
        const filterByCategory = (category) => {
            const key = category.toLowerCase();
            const terms = CATEGORY_ALIASES[key] || [key];
            const nameTerms = NAME_KEYWORDS[key] || [];
            return allCourses.filter(c => {
                const cats = ((c.danh_muc_chinh || '') + ' , ' + (c.danh_muc_con || '')).toLowerCase();
                const name = (c.ten_khoa_hoc || '').toLowerCase();
                return terms.some(t => cats.includes(t)) || nameTerms.some(t => name.includes(t));
            });
        };
        const searchCourses = (text) => {
            const query = text.toLowerCase().trim();
            return allCourses.filter(c => [c.ten_khoa_hoc, c.danh_muc_chinh, c.danh_muc_con]
                .some(v => v && v.toLowerCase().includes(query)));
        };
        const isAllCategory = (category) => category === 'all' || category === 'show-all';

        const renderPagination = () => {
            const paginationContainer = document.getElementById('paginationContainer');
            if (!paginationContainer) return;

            const totalPages = Math.ceil(filteredCourses.length / itemsPerPage);
            
            if (totalPages <= 1) {
                paginationContainer.innerHTML = '';
                return;
            }

            let paginationHTML = '';

            // Nút Trước
            if (currentPage > 1) {
                paginationHTML += `<button class="pagination-btn px-4 py-2 rounded-lg font-medium transition bg-white text-gray-700 border border-gray-300 hover:bg-gray-100 shadow-sm" data-page="${currentPage - 1}">< Trước</button>`;
            }

            // Logic tính toán trang hiển thị
            let startPage = 1;
            let endPage = totalPages;
            
            if (totalPages > 7) {
                if (currentPage <= 4) {
                    endPage = 5;
                } else if (currentPage >= totalPages - 3) {
                    startPage = totalPages - 4;
                } else {
                    startPage = currentPage - 1;
                    endPage = currentPage + 1;
                }
            }

            // Render trang 1 và dấu ...
            if (startPage > 1) {
                paginationHTML += `<button class="pagination-btn px-4 py-2 rounded-lg font-medium transition bg-white text-gray-700 border border-gray-300 hover:bg-gray-100 shadow-sm" data-page="1">1</button>`;
                if (startPage > 2) {
                    paginationHTML += `<span class="px-2 py-2 text-gray-500 font-bold">...</span>`;
                }
            }

            // Các trang ở giữa
            for (let i = startPage; i <= endPage; i++) {
                if (i === currentPage) {
                    paginationHTML += `<button class="pagination-btn px-4 py-2 rounded-lg font-bold transition bg-[#0B132B] text-white shadow-md scale-105" data-page="${i}">${i}</button>`;
                } else {
                    paginationHTML += `<button class="pagination-btn px-4 py-2 rounded-lg font-medium transition bg-white text-gray-700 border border-gray-300 hover:bg-gray-100 shadow-sm" data-page="${i}">${i}</button>`;
                }
            }

            // Render trang cuối và dấu ...
            if (endPage < totalPages) {
                if (endPage < totalPages - 1) {
                    paginationHTML += `<span class="px-2 py-2 text-gray-500 font-bold">...</span>`;
                }
                paginationHTML += `<button class="pagination-btn px-4 py-2 rounded-lg font-medium transition bg-white text-gray-700 border border-gray-300 hover:bg-gray-100 shadow-sm" data-page="${totalPages}">${totalPages}</button>`;
            }

            // Nút Tiếp
            if (currentPage < totalPages) {
                paginationHTML += `<button class="pagination-btn px-4 py-2 rounded-lg font-medium transition bg-white text-gray-700 border border-gray-300 hover:bg-gray-100 shadow-sm" data-page="${currentPage + 1}">Tiếp ></button>`;
            }

            paginationContainer.innerHTML = paginationHTML;
        };

        // Bắt sự kiện click phân trang
        const paginationContainer = document.getElementById('paginationContainer');
        if (paginationContainer) {
            paginationContainer.addEventListener('click', (e) => {
                const btn = e.target.closest('.pagination-btn');
                if (btn) {
                    const page = parseInt(btn.getAttribute('data-page'));
                    if (page && page !== currentPage) {
                        currentPage = page;
                        renderCourses(currentPage);
                        renderPagination();
                        
                        // Cuộn mượt mà lên đầu danh sách
                        const section = courseList.closest('section');
                        if (section) {
                            window.scrollTo({ top: section.offsetTop - 100, behavior: 'smooth' });
                        }
                    }
                }
            });
        }

        // Hàm tạo HTML cho 1 thẻ khóa học
        const generateCourseHTML = (course, index) => {
            let eventBadgeHTML = '';
            if (course.su_kien) {
                const event = course.su_kien.trim();
                let badgeClass = 'bg-primary text-white'; // Default Navy
                let icon = '';
                const eventLower = event.toLowerCase();
                
                if (eventLower === 'flash sale') {
                    badgeClass = 'bg-gradient-to-r from-red-600 via-pink-600 to-red-600 text-white pulse-fast border border-red-500/50 shadow-[0_0_15px_rgba(220,38,38,0.5)]';
                    icon = '⚡ ';
                } else if (eventLower === 'hot') {
                    badgeClass = 'bg-gradient-to-r from-orange-500 to-yellow-500 text-black wiggle border border-yellow-400 shadow-lg';
                    icon = '🔥 ';
                } else if (eventLower === 'mới') {
                    badgeClass = 'bg-emerald-500 text-white animate-bounce shadow-lg border border-emerald-400';
                    icon = '✨ ';
                }
                
                eventBadgeHTML = `
                    <div class="${badgeClass} text-xs font-extrabold px-3 py-1.5 rounded-full z-10 whitespace-nowrap uppercase tracking-wider flex items-center gap-1">
                        ${icon}${event}
                    </div>
                `;
            }

            const revealClasses = "reveal-on-scroll opacity-0 translate-y-4 md:translate-y-12 transition-all duration-500 md:duration-[800ms] ease-out motion-reduce:transition-none motion-reduce:opacity-100 motion-reduce:translate-y-0";
            const delay = index * 100;

            return `
                <div class="${revealClasses} bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl border border-gray-100 transition-all duration-300 group flex flex-col h-full" data-delay="${delay}">
                    <a href="chi-tiet.html?id=${course.id}" class="block relative overflow-hidden aspect-video bg-gray-200">
                        <img src="${(course.anh_bia || '').trim() || FALLBACK_IMG}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt="${course.ten_khoa_hoc}" loading="lazy" decoding="async" class="w-full h-full object-cover group-hover:scale-110 transition duration-500">
                        <!-- Badges -->
                        <div class="absolute top-2 left-2 flex items-start gap-2 flex-wrap max-w-[90%] z-20">
                            ${eventBadgeHTML}
                        </div>
                    </a>
                    <div class="p-5 flex flex-col flex-grow">
                        <a href="chi-tiet.html?id=${course.id}" class="block">
                            <h3 class="font-bold text-lg text-gray-900 mb-2 line-clamp-2 group-hover:text-cta transition">${course.ten_khoa_hoc}</h3>
                        </a>
                        
                        <div class="mt-auto">
                            <!-- Info Row -->
                            <div class="flex items-center justify-between text-xs text-gray-500 mb-4 pb-4 border-b border-gray-100">
                                <div class="flex items-center gap-1.5">
                                    <i class="fa-solid fa-book text-gray-400"></i> ${course.so_bai_giang || '0'} bài giảng
                                </div>
                                <div class="flex items-center gap-1.5">
                                    <i class="fa-solid fa-clock text-gray-400"></i> Sở hữu trọn đời
                                </div>
                            </div>
                            <!-- Price -->
                            <div class="text-center mb-4">
                                <span class="text-2xl font-extrabold text-red-600 block">${course.gia_moi}</span>
                            </div>
                            <!-- Button -->
                            <button type="button" data-course-index="${allCourses.indexOf(course)}" class="btn-add-cart block w-full py-3 px-4 bg-slate-900 text-white font-bold text-center rounded-xl hover:bg-slate-800 transition shadow-md">
                                <i class="fa-solid fa-cart-shopping mr-2"></i> THÊM VÀO GIỎ HÀNG
                            </button>
                        </div>
                    </div>
                </div>
            `;
        };

        // Hàm render cho các khu vực nổi bật
        const renderSpecialSections = () => {
            const sections = [
                { id: 'newCoursesList', keyword: 'mới' },
                { id: 'topCoursesList', keyword: 'top' },
                { id: 'comboCoursesList', keyword: 'combo', name: /combo|trọn bộ/i },
                { id: 'aiCoursesList', keyword: 'ai' }
            ];

            sections.forEach(sec => {
                const container = document.getElementById(sec.id);
                if (!container) return;

                const filtered = allCourses.filter(c => (c.nhom_hien_thi && c.nhom_hien_thi.toLowerCase().includes(sec.keyword))
                    || (sec.name && sec.name.test(c.ten_khoa_hoc || '')));
                const limited = filtered.slice(0, 8); // Giới hạn 8 khóa học
                
                const sectionParent = container.closest('section');
                if (limited.length === 0) {
                    if (sectionParent) sectionParent.style.display = 'none'; // Ẩn nếu không có dữ liệu
                    return;
                }
                
                if (sectionParent) sectionParent.style.display = 'block';
                container.innerHTML = limited.map((course, index) => generateCourseHTML(course, index)).join('');
            });

            // Mũi tên "xuống dưới" phải trỏ tới khu vực kế tiếp đang hiển thị
            const visible = sections.map(sec => document.getElementById(sec.id))
                .map(el => el && el.closest('section'))
                .filter(el => el && el.style.display !== 'none');
            visible.forEach((el, i) => {
                const arrow = el.querySelector('a.animate-bounce');
                if (arrow) arrow.setAttribute('href', '#' + (visible[i + 1] ? visible[i + 1].id : 'courses'));
            });
        };

        // Hàm render giao diện danh sách khóa học chính (có phân trang)
        const renderCourses = (page) => {
            if (!courseList) return;
            courseList.innerHTML = ''; // Xóa grid hiện tại
            
            courseList.classList.remove('animate-fadeIn');
            void courseList.offsetWidth; // Trigger reflow
            courseList.classList.add('animate-fadeIn');

            const start = (page - 1) * itemsPerPage;
            const end = page * itemsPerPage;
            const displayCourses = filteredCourses.slice(start, end);

            if (!displayCourses || displayCourses.length === 0) {
                courseList.innerHTML = '<p class="col-span-1 sm:col-span-2 lg:col-span-4 text-center text-gray-500 py-10 font-medium text-lg">Không tìm thấy khóa học nào trong danh mục này.</p>';
                return;
            }

            const coursesHTML = displayCourses.map((course, index) => generateCourseHTML(course, index)).join('');
            
            courseList.innerHTML = coursesHTML;
            
            // Khởi tạo lại observer cho các phần tử mới render
            if (window.initScrollReveal) {
                window.initScrollReveal();
            }
        };

        // Xử lý sự kiện click "Thêm vào giỏ hàng" bằng Event Delegation
        document.addEventListener('click', (e) => {
            const btn = e.target.closest('.btn-add-cart');
            if (btn) {
                e.preventDefault();
                e.stopPropagation();
                
                const index = btn.getAttribute('data-course-index');
                const course = allCourses[parseInt(index, 10)];
                
                if (course && typeof addToCart === 'function') {
                    addToCart(course);
                } else if (!course) {
                    console.error("Course not found at index:", index);
                } else {
                    console.error("addToCart function is not defined.");
                }
            }
        });

        // Fetch API with SessionStorage Cache
        const CACHE_KEY = 'hihoedu_courses_cache_v2';
        const CACHE_TTL = 3600000; // 1 hour

        const loadCourses = () => {
            let cached = null;
            try {
                cached = sessionStorage.getItem(CACHE_KEY);
                if (cached) {
                    const parsed = JSON.parse(cached);
                    if (new Date().getTime() - parsed.timestamp < CACHE_TTL) {
                        handleData(parsed.data);
                        return;
                    }
                }
            } catch (e) {
                console.warn('SessionStorage not available or parse error', e);
            }

            fetch(CATALOG_URL)
                .then(response => response.json())
                .then(data => {
                    try {
                        sessionStorage.setItem(CACHE_KEY, JSON.stringify({
                            timestamp: new Date().getTime(),
                            data: data
                        }));
                    } catch (e) {
                        console.warn('SessionStorage setItem failed', e);
                    }
                    handleData(data);
                })
                .catch(error => {
                    console.error('Error fetching courses:', error);
                    if (courseLoading) {
                        courseLoading.innerHTML = '<i class="fa-solid fa-triangle-exclamation text-4xl text-red-500 mb-4"></i><p class="text-red-500 font-medium">Lỗi khi tải danh sách khóa học. Vui lòng thử lại sau.</p>';
                    }
                });
        };

        const handleData = (data) => {
            if (courseLoading) courseLoading.remove();
            if (Array.isArray(data) && data.length > 0) {
                allCourses = data; // Lưu lại
                filteredCourses = [...allCourses];
                currentPage = 1;
                
                if (typeof renderSpecialSections === 'function') {
                    renderSpecialSections();
                }
                
                renderCourses(currentPage); // Hiển thị ban đầu
                renderPagination();
                hideEmptyCategories();

                // Mở sẵn danh mục / từ khóa khi đi từ trang khác tới (?danh-muc=..., ?q=...)
                if (courseList) {
                    const params = new URLSearchParams(window.location.search);
                    if (params.get('danh-muc')) showCategory(params.get('danh-muc'));
                    else if (params.get('q')) showSearch(params.get('q'));
                }
            } else {
                if (courseList) courseList.innerHTML = '<p class="col-span-1 sm:col-span-2 lg:col-span-4 text-center text-gray-500">Chưa có khóa học nào.</p>';
            }
        };

        // 4. Lọc theo danh mục / từ khóa rồi cuộn tới danh sách
        const showResults = (courses, label) => {
            const breadcrumbCategory = document.getElementById('breadcrumbCategory');
            const breadcrumbContainer = document.getElementById('breadcrumbContainer');
            if (breadcrumbContainer) breadcrumbContainer.classList.toggle('hidden', !label);
            if (breadcrumbCategory && label) breadcrumbCategory.textContent = label;

            filteredCourses = courses;
            currentPage = 1;
            renderCourses(currentPage);
            renderPagination();

            // Timeout nhỏ để đảm bảo render DOM xong rồi cuộn
            const section = courseList.closest('section');
            if (section) setTimeout(() => section.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
        };
        const showCategory = (category) => isAllCategory(category)
            ? showResults([...allCourses], '')
            : showResults(filterByCategory(category), category);
        const showSearch = (text) => showResults(searchCourses(text), 'Tìm kiếm: ' + text);

        const filterBtns = document.querySelectorAll('.filter-btn');
        filterBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const category = btn.getAttribute('data-category');
                if (courseList) {
                    showCategory(category);
                } else {
                    // Trang khác không có danh sách khóa học: về trang chủ và mở đúng danh mục
                    window.location.href = isAllCategory(category)
                        ? '/#courses'
                        : '/?danh-muc=' + encodeURIComponent(category) + '#courses';
                }
            });
        });

        // Ẩn mục chưa có khóa nào (tự hiện lại khi bảng dữ liệu có khóa)
        const hideEmptyCategories = () => {
            filterBtns.forEach(btn => {
                const category = btn.getAttribute('data-category');
                if (!category || isAllCategory(category) || filterByCategory(category).length) return;
                (btn.closest('li') || btn).classList.add('hidden');
                btn.classList.add('hidden');
            });
            document.querySelectorAll('li > div ul').forEach(sub => {
                if ([...sub.children].every(li => li.classList.contains('hidden'))) {
                    sub.parentElement.closest('li').classList.add('hidden');
                }
            });
        };

                // 5. Search Logic (Live Autocomplete)
        const setupLiveSearch = (inputId, dropdownId) => {
            const input = document.getElementById(inputId);
            const dropdown = document.getElementById(dropdownId);
            
            if (!input || !dropdown) return;
            
            input.addEventListener('input', (e) => {
                const query = e.target.value.toLowerCase().trim();
                
                if (query === '') {
                    dropdown.classList.add('hidden');
                    return;
                }
                
                // Fuzzy search filtering
                const results = searchCourses(query).slice(0, 8); // Giới hạn 8 kết quả
                
                dropdown.innerHTML = '';
                
                if (results.length > 0) {
                    let html = '<div class="p-2">';
                    results.forEach(course => {
                        const coverImg = (course.anh_bia || '').trim() || FALLBACK_IMG;
                        const originalPriceStr = course.gia_cu || '0đ';
                        const currentPriceStr = course.gia_moi || '0đ';
                        
                        html += '<a href="chi-tiet.html?id=' + encodeURIComponent(course.id) + '" class="flex items-center gap-3 p-3 hover:bg-gray-50 rounded-xl transition cursor-pointer group">' +
                                '<img src="' + coverImg + '" alt="Course" class="w-16 h-12 object-cover rounded-md shadow-sm">' +
                                '<div class="flex-1">' +
                                    '<h4 class="text-sm font-bold text-gray-800 line-clamp-1 group-hover:text-blue-600 transition">' + course.ten_khoa_hoc + '</h4>' +
                                    '<div class="flex items-center gap-2 mt-1">' +
                                        '<span class="text-xs font-extrabold text-red-600">' + currentPriceStr + '</span>' +
                                        '<span class="text-[10px] text-gray-400 line-through">' + originalPriceStr + '</span>' +
                                    '</div>' +
                                '</div>' +
                            '</a>';
                    });
                    html += '</div>';
                    dropdown.innerHTML = html;
                } else {
                    dropdown.innerHTML = '<div class="p-6 text-center text-gray-500 text-sm"><i class="fa-solid fa-magnifying-glass mb-2 text-xl text-gray-300 block"></i>Không tìm thấy khóa học nào phù hợp.</div>';
                }
                
                dropdown.classList.remove('hidden');
            });
            
            // Enter hoặc nút "Tìm kiếm": hiện toàn bộ kết quả
            const submitSearch = () => {
                const text = input.value.trim();
                if (!text) { input.focus(); return; }
                dropdown.classList.add('hidden');
                if (courseList) showSearch(text);
                else window.location.href = '/?q=' + encodeURIComponent(text) + '#courses';
            };
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') { e.preventDefault(); submitSearch(); }
            });
            const searchBtn = input.parentElement.querySelector('button');
            if (searchBtn) searchBtn.addEventListener('click', (e) => { e.preventDefault(); submitSearch(); });

            // Hide dropdown when clicking outside
            document.addEventListener('click', (e) => {
                if (!input.contains(e.target) && !dropdown.contains(e.target)) {
                    dropdown.classList.add('hidden');
                }
            });
            
            // Re-show dropdown on input focus if there is text
            input.addEventListener('focus', () => {
                if (input.value.trim() !== '') {
                    dropdown.classList.remove('hidden');
                }
            });
        };
        
        setupLiveSearch('searchInput', 'searchDropdownDesktop');
        setupLiveSearch('mobileSearchInput', 'searchDropdownMobile');

        loadCourses();
    }

    // ==========================================
    // UI/UX UPGRADES: Scroll Animations & Progress
    // ==========================================

    // A. Navbar Scroll Effect & Progress Bar
    const header = document.querySelector('header');
    const scrollProgress = document.getElementById('scrollProgress');

    window.addEventListener('scroll', () => {
        // Navbar Effect
        if (window.scrollY > 50) {
            header.classList.remove('bg-white', 'py-3');
            header.classList.add('bg-white/90', 'backdrop-blur-md', 'shadow-sm', 'py-2');
        } else {
            header.classList.add('bg-white', 'py-3');
            header.classList.remove('bg-white/90', 'backdrop-blur-md', 'shadow-sm', 'py-2');
        }

        // Scroll Progress Bar
        if (scrollProgress) {
            const scrollTop = document.documentElement.scrollTop || document.body.scrollTop;
            const scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
            const scrolled = (scrollTop / scrollHeight) * 100;
            scrollProgress.style.width = scrolled + '%';
        }
    });

    // B. IntersectionObserver for Scroll Reveal & Staggered Grid
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!prefersReducedMotion) {
        const observerOptions = {
            root: null,
            rootMargin: '0px',
            threshold: 0.15 // Triggers when 15% of the element is visible
        };

        const revealObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const el = entry.target;
                    
                    // Xử lý Staggered Animation cho Grid Khóa học (các phần tử có data-delay)
                    const delay = el.getAttribute('data-delay');
                    if (delay) {
                        setTimeout(() => {
                            el.classList.remove('opacity-0', 'translate-y-12', 'translate-y-4', 'md:translate-y-12');
                            el.classList.add('opacity-100', 'translate-y-0', 'md:translate-y-0');
                        }, parseInt(delay));
                    } else {
                        // Reveal bình thường
                        el.classList.remove('opacity-0', 'translate-y-12', 'translate-y-4', 'md:translate-y-12');
                        el.classList.add('opacity-100', 'translate-y-0', 'md:translate-y-0');
                    }
                    
                    // Ngừng observe sau khi đã hiện (chạy 1 lần)
                    observer.unobserve(el);
                }
            });
        }, observerOptions);

        // Khởi tạo observer cho tất cả các phần tử có class 'reveal-on-scroll'
        // Cần gọi lại hàm này sau khi render danh sách khóa học động
        window.initScrollReveal = () => {
            // Tự động chuyển đổi các thẻ cũ dùng data-aos thành reveal-on-scroll
            const aosElements = document.querySelectorAll('[data-aos]:not(.revealed)');
            aosElements.forEach(el => {
                el.classList.add('reveal-on-scroll', 'opacity-0', 'translate-y-4', 'md:translate-y-12', 'transition-all', 'duration-500', 'md:duration-[800ms]', 'ease-out', 'motion-reduce:transition-none', 'motion-reduce:opacity-100', 'motion-reduce:translate-y-0');
                
                // Xử lý delay cũ của AOS nếu có
                const delay = el.getAttribute('data-aos-delay');
                if (delay) el.setAttribute('data-delay', delay);
                
                el.removeAttribute('data-aos');
            });

            const revealElements = document.querySelectorAll('.reveal-on-scroll:not(.revealed)');
            revealElements.forEach(el => {
                revealObserver.observe(el);
                el.classList.add('revealed'); // Đánh dấu đã observe để không bị lặp
            });
        };

        // Chạy lần đầu
        initScrollReveal();
    }
});

// Security Anti-Inspect
document.addEventListener('contextmenu', event => event.preventDefault());
document.onkeydown = function(e) {
    if(e.keyCode == 123) { return false; }
    if(e.ctrlKey && e.shiftKey && e.keyCode == 'I'.charCodeAt(0)) { return false; }
    if(e.ctrlKey && e.shiftKey && e.keyCode == 'C'.charCodeAt(0)) { return false; }
    if(e.ctrlKey && e.shiftKey && e.keyCode == 'J'.charCodeAt(0)) { return false; }
    if(e.ctrlKey && e.keyCode == 'U'.charCodeAt(0)) { return false; }
};
