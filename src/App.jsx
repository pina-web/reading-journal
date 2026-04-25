import React, { useState, useEffect } from 'react';
import { BookOpen, BookMarked, Library, PenLine, Plus, X, Search, Calendar, Star, Trash2, Edit3, Check, ChevronRight, Home, Filter } from 'lucide-react';

export default function ReadingJournal() {
  const [activeTab, setActiveTab] = useState('home');
  const [books, setBooks] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [editingReview, setEditingReview] = useState(null);
  const [selectedBookForReview, setSelectedBookForReview] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('전체');
  const [loading, setLoading] = useState(true);

  // 카테고리 (파스텔톤 인덱스)
  const categories = [
    { name: '소설', color: '#FFD9D9', textColor: '#8B4444' },
    { name: '에세이', color: '#FFE8CC', textColor: '#8B5A2B' },
    { name: '인문', color: '#FFF4CC', textColor: '#7A6B1F' },
    { name: '과학', color: '#D9F2D9', textColor: '#3D6B3D' },
    { name: '경제', color: '#CCE8F4', textColor: '#2B5F7A' },
    { name: '자기계발', color: '#E0D9F2', textColor: '#5A4B8B' },
    { name: '예술', color: '#F2D9E8', textColor: '#8B4470' },
    { name: '기타', color: '#E8E8E8', textColor: '#555555' },
  ];

  const getCategoryStyle = (catName) => {
    return categories.find(c => c.name === catName) || categories[categories.length - 1];
  };

  // 데이터 로드
  useEffect(() => {
    try {
      const booksData = localStorage.getItem('books');
      if (booksData) setBooks(JSON.parse(booksData));
      const reviewsData = localStorage.getItem('reviews');
      if (reviewsData) setReviews(JSON.parse(reviewsData));
    } catch (e) {
      console.error('데이터 로드 실패:', e);
    }
    setLoading(false);
  }, []);

  // 책 저장
  const saveBooks = async (newBooks) => {
    setBooks(newBooks);
    try {
      await window.storage.set('books', JSON.stringify(newBooks));
    } catch (e) {
      console.error('저장 실패:', e);
    }
  };

  // 감상문 저장
  const saveReviews = async (newReviews) => {
    setReviews(newReviews);
    try {
      await window.storage.set('reviews', JSON.stringify(newReviews));
    } catch (e) {
      console.error('저장 실패:', e);
    }
  };

  // 통계
  const readingBooks = books.filter(b => b.status === 'reading');
  const finishedBooks = books.filter(b => b.status === 'finished');
  const totalPages = finishedBooks.reduce((sum, b) => sum + (parseInt(b.totalPages) || 0), 0);

  // 책 추가/수정
  const handleSaveBook = (bookData) => {
    if (editingBook) {
      saveBooks(books.map(b => b.id === editingBook.id ? { ...b, ...bookData } : b));
    } else {
      const newBook = {
        id: Date.now().toString(),
        ...bookData,
        addedDate: new Date().toISOString(),
      };
      saveBooks([...books, newBook]);
    }
    setShowAddModal(false);
    setEditingBook(null);
  };

  // 책 삭제
  const handleDeleteBook = (id) => {
    if (window.confirm('이 책을 삭제하시겠어요?')) {
      saveBooks(books.filter(b => b.id !== id));
      saveReviews(reviews.filter(r => r.bookId !== id));
    }
  };

  // 진행률 업데이트
  const updateProgress = (id, currentPage) => {
    const book = books.find(b => b.id === id);
    const total = parseInt(book.totalPages) || 1;
    const current = parseInt(currentPage) || 0;
    const updated = {
      ...book,
      currentPage: current,
      status: current >= total ? 'finished' : 'reading',
      finishedDate: current >= total && book.status !== 'finished' ? new Date().toISOString() : book.finishedDate,
    };
    saveBooks(books.map(b => b.id === id ? updated : b));
  };

  // 감상문 저장
  const handleSaveReview = (reviewData) => {
    if (editingReview) {
      saveReviews(reviews.map(r => r.id === editingReview.id ? { ...r, ...reviewData, updatedDate: new Date().toISOString() } : r));
    } else {
      const newReview = {
        id: Date.now().toString(),
        bookId: selectedBookForReview?.id,
        bookTitle: selectedBookForReview?.title,
        bookAuthor: selectedBookForReview?.author,
        ...reviewData,
        createdDate: new Date().toISOString(),
      };
      saveReviews([...reviews, newReview]);
    }
    setShowReviewModal(false);
    setEditingReview(null);
    setSelectedBookForReview(null);
  };

  const handleDeleteReview = (id) => {
    if (window.confirm('이 감상문을 삭제하시겠어요?')) {
      saveReviews(reviews.filter(r => r.id !== id));
    }
  };

  // 필터링
  const filteredFinished = finishedBooks.filter(b => {
    const matchSearch = !searchQuery || b.title.toLowerCase().includes(searchQuery.toLowerCase()) || b.author?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchCategory = filterCategory === '전체' || b.category === filterCategory;
    return matchSearch && matchCategory;
  });

  // 월별 그룹화
  const groupedByMonth = filteredFinished.reduce((acc, book) => {
    const date = new Date(book.finishedDate || book.addedDate);
    const key = `${date.getFullYear()}년 ${date.getMonth() + 1}월`;
    if (!acc[key]) acc[key] = [];
    acc[key].push(book);
    return acc;
  }, {});

  if (loading) {
    return (
      <div style={styles.loadingScreen}>
        <BookOpen size={32} style={{ color: '#1F4D3F', animation: 'pulse 1.5s ease-in-out infinite' }} />
      </div>
    );
  }

  return (
    <div style={styles.app}>
      <style>{`
        * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
        body { margin: 0; }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideUp {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
        .fade-in { animation: fadeIn 0.4s ease-out; }
        .modal-content { animation: slideUp 0.3s ease-out; }
        button { font-family: inherit; cursor: pointer; }
        input, textarea, select { font-family: inherit; }
        input:focus, textarea:focus, select:focus { outline: none; border-color: #1F4D3F !important; }
        .tab-btn:hover { background: #F5F5F0; }
        .book-card:hover { transform: translateY(-2px); box-shadow: 0 4px 16px rgba(0,0,0,0.08); }
        .book-card { transition: all 0.2s ease; }
        .icon-btn:hover { background: #F0F0EB; }
        .icon-btn { transition: background 0.15s ease; }
        .primary-btn:hover { background: #16382E; }
        .primary-btn { transition: background 0.15s ease; }
        .progress-bar-fill { transition: width 0.3s ease; }
        @media (max-width: 640px) {
          .desktop-only { display: none !important; }
        }
        @media (min-width: 641px) {
          .mobile-only { display: none !important; }
        }
      `}</style>

      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerInner}>
          <div style={styles.logo}>
            <div style={styles.logoIcon}>
              <BookOpen size={20} style={{ color: '#FAFAF7' }} />
            </div>
            <div>
              <h1 style={styles.logoTitle}>나의 독서 기록</h1>
              <p style={styles.logoSubtitle}>Reading Journal</p>
            </div>
          </div>
          <button
            className="primary-btn"
            style={styles.addBtn}
            onClick={() => { setEditingBook(null); setShowAddModal(true); }}
          >
            <Plus size={18} />
            <span className="desktop-only">책 추가</span>
          </button>
        </div>
      </header>

      {/* Tab Navigation */}
      <nav style={styles.tabNav}>
        <div style={styles.tabNavInner}>
          {[
            { id: 'home', label: '홈', icon: Home },
            { id: 'reading', label: '읽는 중', icon: BookMarked, count: readingBooks.length },
            { id: 'library', label: '서재', icon: Library, count: finishedBooks.length },
            { id: 'reviews', label: '감상문', icon: PenLine, count: reviews.length },
          ].map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                className="tab-btn"
                onClick={() => setActiveTab(tab.id)}
                style={{
                  ...styles.tabBtn,
                  ...(active ? styles.tabBtnActive : {}),
                }}
              >
                <Icon size={16} />
                <span>{tab.label}</span>
                {tab.count !== undefined && tab.count > 0 && (
                  <span style={{ ...styles.tabCount, ...(active ? styles.tabCountActive : {}) }}>{tab.count}</span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Content */}
      <main style={styles.main}>
        {/* HOME TAB */}
        {activeTab === 'home' && (
          <div className="fade-in">
            {/* Stats */}
            <section style={styles.statsGrid}>
              <div style={styles.statCard}>
                <div style={styles.statLabel}>읽고 있는 책</div>
                <div style={styles.statValue}>{readingBooks.length}<span style={styles.statUnit}>권</span></div>
              </div>
              <div style={{ ...styles.statCard, ...styles.statCardAccent }}>
                <div style={{ ...styles.statLabel, color: 'rgba(250,250,247,0.7)' }}>다 읽은 책</div>
                <div style={{ ...styles.statValue, color: '#FAFAF7' }}>{finishedBooks.length}<span style={styles.statUnit}>권</span></div>
              </div>
              <div style={styles.statCard}>
                <div style={styles.statLabel}>총 페이지</div>
                <div style={styles.statValue}>{totalPages.toLocaleString()}<span style={styles.statUnit}>p</span></div>
              </div>
              <div style={styles.statCard}>
                <div style={styles.statLabel}>감상문</div>
                <div style={styles.statValue}>{reviews.length}<span style={styles.statUnit}>편</span></div>
              </div>
            </section>

            {/* 읽는 중인 책 */}
            <section style={styles.section}>
              <div style={styles.sectionHeader}>
                <h2 style={styles.sectionTitle}>지금 읽는 중</h2>
                {readingBooks.length > 0 && (
                  <button style={styles.linkBtn} onClick={() => setActiveTab('reading')}>
                    전체 보기 <ChevronRight size={14} />
                  </button>
                )}
              </div>
              {readingBooks.length === 0 ? (
                <EmptyState
                  icon={BookMarked}
                  title="읽고 있는 책이 없어요"
                  description="새 책을 추가해서 독서를 시작해보세요"
                  action={() => { setEditingBook(null); setShowAddModal(true); }}
                  actionLabel="책 추가하기"
                />
              ) : (
                <div style={styles.bookGrid}>
                  {readingBooks.slice(0, 3).map(book => (
                    <BookCard
                      key={book.id}
                      book={book}
                      categoryStyle={getCategoryStyle(book.category)}
                      onUpdateProgress={updateProgress}
                      onEdit={() => { setEditingBook(book); setShowAddModal(true); }}
                      onDelete={() => handleDeleteBook(book.id)}
                      onWriteReview={() => { setSelectedBookForReview(book); setEditingReview(null); setShowReviewModal(true); }}
                      showProgress
                    />
                  ))}
                </div>
              )}
            </section>

            {/* 최근 읽은 책 */}
            {finishedBooks.length > 0 && (
              <section style={styles.section}>
                <div style={styles.sectionHeader}>
                  <h2 style={styles.sectionTitle}>최근 완독</h2>
                  <button style={styles.linkBtn} onClick={() => setActiveTab('library')}>
                    서재 보기 <ChevronRight size={14} />
                  </button>
                </div>
                <div style={styles.bookGrid}>
                  {finishedBooks.slice(-3).reverse().map(book => (
                    <BookCard
                      key={book.id}
                      book={book}
                      categoryStyle={getCategoryStyle(book.category)}
                      onEdit={() => { setEditingBook(book); setShowAddModal(true); }}
                      onDelete={() => handleDeleteBook(book.id)}
                      onWriteReview={() => { setSelectedBookForReview(book); setEditingReview(null); setShowReviewModal(true); }}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* READING TAB */}
        {activeTab === 'reading' && (
          <div className="fade-in">
            <div style={styles.pageHeader}>
              <h2 style={styles.pageTitle}>읽는 중인 책</h2>
              <p style={styles.pageSubtitle}>{readingBooks.length}권의 책을 읽고 있어요</p>
            </div>
            {readingBooks.length === 0 ? (
              <EmptyState
                icon={BookMarked}
                title="아직 읽고 있는 책이 없어요"
                description="새 책을 추가하고 페이지를 기록해보세요"
                action={() => { setEditingBook(null); setShowAddModal(true); }}
                actionLabel="책 추가하기"
              />
            ) : (
              <div style={styles.bookGrid}>
                {readingBooks.map(book => (
                  <BookCard
                    key={book.id}
                    book={book}
                    categoryStyle={getCategoryStyle(book.category)}
                    onUpdateProgress={updateProgress}
                    onEdit={() => { setEditingBook(book); setShowAddModal(true); }}
                    onDelete={() => handleDeleteBook(book.id)}
                    onWriteReview={() => { setSelectedBookForReview(book); setEditingReview(null); setShowReviewModal(true); }}
                    showProgress
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* LIBRARY TAB */}
        {activeTab === 'library' && (
          <div className="fade-in">
            <div style={styles.pageHeader}>
              <h2 style={styles.pageTitle}>나의 서재</h2>
              <p style={styles.pageSubtitle}>{finishedBooks.length}권의 책을 완독했어요</p>
            </div>

            {/* Search & Filter */}
            <div style={styles.searchBar}>
              <div style={styles.searchInputWrap}>
                <Search size={16} style={styles.searchIcon} />
                <input
                  type="text"
                  placeholder="제목 또는 저자로 검색"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={styles.searchInput}
                />
              </div>
            </div>

            {/* Category filter */}
            <div style={styles.categoryFilter}>
              <button
                onClick={() => setFilterCategory('전체')}
                style={{
                  ...styles.categoryChip,
                  ...(filterCategory === '전체' ? { background: '#1F1F1F', color: '#FAFAF7', borderColor: '#1F1F1F' } : {}),
                }}
              >
                전체
              </button>
              {categories.map(cat => (
                <button
                  key={cat.name}
                  onClick={() => setFilterCategory(cat.name)}
                  style={{
                    ...styles.categoryChip,
                    background: filterCategory === cat.name ? cat.color : '#FAFAF7',
                    color: filterCategory === cat.name ? cat.textColor : '#555',
                    borderColor: filterCategory === cat.name ? cat.color : '#E5E5DD',
                    fontWeight: filterCategory === cat.name ? 600 : 400,
                  }}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {filteredFinished.length === 0 ? (
              <EmptyState
                icon={Library}
                title={searchQuery || filterCategory !== '전체' ? '검색 결과가 없어요' : '아직 완독한 책이 없어요'}
                description={searchQuery || filterCategory !== '전체' ? '다른 조건으로 찾아보세요' : '책을 다 읽으면 이곳에 모여요'}
              />
            ) : (
              Object.entries(groupedByMonth).sort((a, b) => b[0].localeCompare(a[0])).map(([month, monthBooks]) => (
                <section key={month} style={styles.monthSection}>
                  <div style={styles.monthHeader}>
                    <Calendar size={14} />
                    <span>{month}</span>
                    <span style={styles.monthCount}>{monthBooks.length}권</span>
                  </div>
                  <div style={styles.bookGrid}>
                    {monthBooks.map(book => (
                      <BookCard
                        key={book.id}
                        book={book}
                        categoryStyle={getCategoryStyle(book.category)}
                        onEdit={() => { setEditingBook(book); setShowAddModal(true); }}
                        onDelete={() => handleDeleteBook(book.id)}
                        onWriteReview={() => { setSelectedBookForReview(book); setEditingReview(null); setShowReviewModal(true); }}
                      />
                    ))}
                  </div>
                </section>
              ))
            )}
          </div>
        )}

        {/* REVIEWS TAB */}
        {activeTab === 'reviews' && (
          <div className="fade-in">
            <div style={styles.pageHeader}>
              <h2 style={styles.pageTitle}>나의 감상문</h2>
              <p style={styles.pageSubtitle}>{reviews.length}편의 감상문을 기록했어요</p>
            </div>
            {reviews.length === 0 ? (
              <EmptyState
                icon={PenLine}
                title="아직 감상문이 없어요"
                description="책을 읽고 떠오른 생각을 기록해보세요"
              />
            ) : (
              <div style={styles.reviewList}>
                {[...reviews].reverse().map(review => {
                  const book = books.find(b => b.id === review.bookId);
                  const catStyle = book ? getCategoryStyle(book.category) : categories[categories.length - 1];
                  return (
                    <article key={review.id} style={styles.reviewCard} className="fade-in">
                      <div style={styles.reviewHeader}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ ...styles.categoryBadge, background: catStyle.color, color: catStyle.textColor }}>
                            {book?.category || '기타'}
                          </div>
                          <h3 style={styles.reviewBookTitle}>{review.bookTitle}</h3>
                          {review.bookAuthor && <p style={styles.reviewBookAuthor}>{review.bookAuthor}</p>}
                        </div>
                        <div style={styles.reviewActions}>
                          <button className="icon-btn" style={styles.iconBtn} onClick={() => { setEditingReview(review); setSelectedBookForReview(book); setShowReviewModal(true); }}>
                            <Edit3 size={14} />
                          </button>
                          <button className="icon-btn" style={styles.iconBtn} onClick={() => handleDeleteReview(review.id)}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                      {review.rating > 0 && (
                        <div style={styles.ratingRow}>
                          {[1, 2, 3, 4, 5].map(i => (
                            <Star
                              key={i}
                              size={14}
                              fill={i <= review.rating ? '#1F4D3F' : 'none'}
                              color={i <= review.rating ? '#1F4D3F' : '#D5D5CD'}
                            />
                          ))}
                        </div>
                      )}
                      {review.title && <h4 style={styles.reviewTitle}>{review.title}</h4>}
                      <p style={styles.reviewContent}>{review.content}</p>
                      <div style={styles.reviewMeta}>
                        <span>{new Date(review.createdDate).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Add/Edit Book Modal */}
      {showAddModal && (
        <BookModal
          book={editingBook}
          categories={categories}
          onSave={handleSaveBook}
          onClose={() => { setShowAddModal(false); setEditingBook(null); }}
        />
      )}

      {/* Review Modal */}
      {showReviewModal && (
        <ReviewModal
          review={editingReview}
          book={selectedBookForReview}
          books={books}
          onSave={handleSaveReview}
          onClose={() => { setShowReviewModal(false); setEditingReview(null); setSelectedBookForReview(null); }}
          onSelectBook={setSelectedBookForReview}
        />
      )}
    </div>
  );
}

// ============ Sub Components ============

function BookCard({ book, categoryStyle, onUpdateProgress, onEdit, onDelete, onWriteReview, showProgress }) {
  const [editingProgress, setEditingProgress] = useState(false);
  const [tempPage, setTempPage] = useState(book.currentPage || 0);

  const total = parseInt(book.totalPages) || 0;
  const current = parseInt(book.currentPage) || 0;
  const percent = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;

  const handleSaveProgress = () => {
    onUpdateProgress(book.id, tempPage);
    setEditingProgress(false);
  };

  return (
    <article className="book-card" style={styles.bookCard}>
      <div style={styles.bookCardHeader}>
        <div style={{ ...styles.categoryBadge, background: categoryStyle.color, color: categoryStyle.textColor }}>
          {book.category || '기타'}
        </div>
        <div style={styles.bookCardActions}>
          <button className="icon-btn" style={styles.iconBtnSmall} onClick={onEdit} aria-label="수정">
            <Edit3 size={12} />
          </button>
          <button className="icon-btn" style={styles.iconBtnSmall} onClick={onDelete} aria-label="삭제">
            <Trash2 size={12} />
          </button>
        </div>
      </div>

      <h3 style={styles.bookTitle}>{book.title}</h3>
      {book.author && <p style={styles.bookAuthor}>{book.author}</p>}

      {showProgress && total > 0 && (
        <div style={styles.progressSection}>
          {editingProgress ? (
            <div style={styles.progressEdit}>
              <input
                type="number"
                value={tempPage}
                onChange={(e) => setTempPage(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveProgress()}
                style={styles.progressInput}
                min="0"
                max={total}
                autoFocus
              />
              <span style={styles.progressTotal}>/ {total}p</span>
              <button className="icon-btn" style={styles.iconBtnSmall} onClick={handleSaveProgress}>
                <Check size={14} />
              </button>
            </div>
          ) : (
            <button onClick={() => { setTempPage(current); setEditingProgress(true); }} style={styles.progressDisplay}>
              <div style={styles.progressLabels}>
                <span style={styles.progressText}>{current} / {total}p</span>
                <span style={styles.progressPercent}>{percent}%</span>
              </div>
              <div style={styles.progressBar}>
                <div className="progress-bar-fill" style={{ ...styles.progressBarFill, width: `${percent}%` }} />
              </div>
            </button>
          )}
        </div>
      )}

      {!showProgress && book.finishedDate && (
        <div style={styles.finishedDate}>
          <Calendar size={11} />
          <span>{new Date(book.finishedDate).toLocaleDateString('ko-KR', { year: 'numeric', month: 'short', day: 'numeric' })}</span>
        </div>
      )}

      <button onClick={onWriteReview} style={styles.reviewBtn}>
        <PenLine size={12} />
        감상문 쓰기
      </button>
    </article>
  );
}

function EmptyState({ icon: Icon, title, description, action, actionLabel }) {
  return (
    <div style={styles.emptyState}>
      <div style={styles.emptyIconWrap}>
        <Icon size={28} style={{ color: '#A8A89E' }} />
      </div>
      <h3 style={styles.emptyTitle}>{title}</h3>
      <p style={styles.emptyDesc}>{description}</p>
      {action && (
        <button className="primary-btn" style={styles.emptyAction} onClick={action}>
          <Plus size={16} />
          {actionLabel}
        </button>
      )}
    </div>
  );
}

function BookModal({ book, categories, onSave, onClose }) {
  const [form, setForm] = useState({
    title: book?.title || '',
    author: book?.author || '',
    category: book?.category || '소설',
    totalPages: book?.totalPages || '',
    currentPage: book?.currentPage || 0,
    status: book?.status || 'reading',
  });

  const handleSubmit = () => {
    if (!form.title.trim()) {
      alert('책 제목을 입력해주세요');
      return;
    }
    onSave({
      ...form,
      currentPage: parseInt(form.currentPage) || 0,
      totalPages: parseInt(form.totalPages) || 0,
    });
  };

  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div className="modal-content" style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.modalHeader}>
          <h2 style={styles.modalTitle}>{book ? '책 정보 수정' : '새 책 추가'}</h2>
          <button className="icon-btn" style={styles.iconBtn} onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div style={styles.modalBody}>
          <div style={styles.field}>
            <label style={styles.label}>제목 <span style={styles.required}>*</span></label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              style={styles.input}
              placeholder="책 제목을 입력하세요"
              autoFocus
            />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>저자</label>
            <input
              type="text"
              value={form.author}
              onChange={(e) => setForm({ ...form, author: e.target.value })}
              style={styles.input}
              placeholder="저자 이름"
            />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>카테고리</label>
            <div style={styles.categoryGrid}>
              {categories.map(cat => (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => setForm({ ...form, category: cat.name })}
                  style={{
                    ...styles.categoryOption,
                    background: form.category === cat.name ? cat.color : '#FAFAF7',
                    color: form.category === cat.name ? cat.textColor : '#777',
                    borderColor: form.category === cat.name ? cat.color : '#E5E5DD',
                    fontWeight: form.category === cat.name ? 600 : 400,
                  }}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>
          <div style={styles.fieldRow}>
            <div style={styles.field}>
              <label style={styles.label}>현재 페이지</label>
              <input
                type="number"
                value={form.currentPage}
                onChange={(e) => setForm({ ...form, currentPage: e.target.value })}
                style={styles.input}
                placeholder="0"
                min="0"
              />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>총 페이지</label>
              <input
                type="number"
                value={form.totalPages}
                onChange={(e) => setForm({ ...form, totalPages: e.target.value })}
                style={styles.input}
                placeholder="0"
                min="0"
              />
            </div>
          </div>
          <div style={styles.field}>
            <label style={styles.label}>상태</label>
            <div style={styles.statusGroup}>
              <button
                type="button"
                onClick={() => setForm({ ...form, status: 'reading' })}
                style={{
                  ...styles.statusBtn,
                  ...(form.status === 'reading' ? styles.statusBtnActive : {}),
                }}
              >
                <BookMarked size={14} />
                읽는 중
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, status: 'finished' })}
                style={{
                  ...styles.statusBtn,
                  ...(form.status === 'finished' ? styles.statusBtnActive : {}),
                }}
              >
                <Check size={14} />
                완독
              </button>
            </div>
          </div>
        </div>
        <div style={styles.modalFooter}>
          <button onClick={onClose} style={styles.btnSecondary}>취소</button>
          <button onClick={handleSubmit} className="primary-btn" style={styles.btnPrimary}>
            {book ? '수정 완료' : '추가하기'}
          </button>
        </div>
      </div>
    </div>
  );
}

function ReviewModal({ review, book, books, onSave, onClose, onSelectBook }) {
  const [form, setForm] = useState({
    title: review?.title || '',
    content: review?.content || '',
    rating: review?.rating || 0,
  });

  const handleSubmit = () => {
    if (!book) {
      alert('책을 선택해주세요');
      return;
    }
    if (!form.content.trim()) {
      alert('감상문 내용을 입력해주세요');
      return;
    }
    onSave(form);
  };

  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div className="modal-content" style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.modalHeader}>
          <h2 style={styles.modalTitle}>{review ? '감상문 수정' : '감상문 쓰기'}</h2>
          <button className="icon-btn" style={styles.iconBtn} onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div style={styles.modalBody}>
          {!book ? (
            <div style={styles.field}>
              <label style={styles.label}>책 선택 <span style={styles.required}>*</span></label>
              <select
                onChange={(e) => onSelectBook(books.find(b => b.id === e.target.value))}
                style={styles.input}
                defaultValue=""
              >
                <option value="" disabled>책을 선택하세요</option>
                {books.map(b => (
                  <option key={b.id} value={b.id}>{b.title} {b.author && `- ${b.author}`}</option>
                ))}
              </select>
            </div>
          ) : (
            <div style={styles.selectedBook}>
              <div style={styles.selectedBookLabel}>선택된 책</div>
              <div style={styles.selectedBookTitle}>{book.title}</div>
              {book.author && <div style={styles.selectedBookAuthor}>{book.author}</div>}
            </div>
          )}

          <div style={styles.field}>
            <label style={styles.label}>별점</label>
            <div style={styles.starGroup}>
              {[1, 2, 3, 4, 5].map(i => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setForm({ ...form, rating: form.rating === i ? 0 : i })}
                  style={styles.starBtn}
                >
                  <Star
                    size={26}
                    fill={i <= form.rating ? '#1F4D3F' : 'none'}
                    color={i <= form.rating ? '#1F4D3F' : '#D5D5CD'}
                  />
                </button>
              ))}
            </div>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>제목 (선택)</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              style={styles.input}
              placeholder="감상문 제목"
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>감상문 <span style={styles.required}>*</span></label>
            <textarea
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              style={{ ...styles.input, ...styles.textarea }}
              placeholder="이 책을 읽고 어떤 생각이 들었나요?"
              rows={8}
            />
          </div>
        </div>
        <div style={styles.modalFooter}>
          <button onClick={onClose} style={styles.btnSecondary}>취소</button>
          <button onClick={handleSubmit} className="primary-btn" style={styles.btnPrimary}>
            {review ? '수정 완료' : '저장하기'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ============ Styles ============
const styles = {
  app: {
    minHeight: '100vh',
    background: '#FAFAF7',
    color: '#1F1F1F',
    fontFamily: '"Pretendard", "Noto Sans KR", -apple-system, BlinkMacSystemFont, system-ui, sans-serif',
    paddingBottom: 40,
  },
  loadingScreen: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#FAFAF7',
  },
  header: {
    background: '#FAFAF7',
    borderBottom: '1px solid #EBEBE3',
    position: 'sticky',
    top: 0,
    zIndex: 50,
    backdropFilter: 'blur(12px)',
  },
  headerInner: {
    maxWidth: 1100,
    margin: '0 auto',
    padding: '16px 20px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  logoIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    background: '#1F4D3F',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  logoTitle: {
    fontSize: 17,
    fontWeight: 700,
    margin: 0,
    letterSpacing: '-0.02em',
    color: '#1F1F1F',
  },
  logoSubtitle: {
    fontSize: 11,
    color: '#888',
    margin: 0,
    fontFamily: '"Cormorant Garamond", "Georgia", serif',
    fontStyle: 'italic',
    letterSpacing: '0.05em',
  },
  addBtn: {
    background: '#1F4D3F',
    color: '#FAFAF7',
    border: 'none',
    borderRadius: 10,
    padding: '10px 16px',
    fontSize: 14,
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    gap: 6,
  },
  tabNav: {
    background: '#FAFAF7',
    borderBottom: '1px solid #EBEBE3',
    position: 'sticky',
    top: 71,
    zIndex: 49,
    overflowX: 'auto',
    WebkitOverflowScrolling: 'touch',
  },
  tabNavInner: {
    maxWidth: 1100,
    margin: '0 auto',
    padding: '0 20px',
    display: 'flex',
    gap: 4,
    minWidth: 'max-content',
  },
  tabBtn: {
    background: 'transparent',
    border: 'none',
    padding: '14px 14px',
    fontSize: 13.5,
    fontWeight: 500,
    color: '#888',
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    borderBottom: '2px solid transparent',
    transition: 'all 0.15s ease',
    whiteSpace: 'nowrap',
  },
  tabBtnActive: {
    color: '#1F4D3F',
    borderBottomColor: '#1F4D3F',
    fontWeight: 600,
  },
  tabCount: {
    background: '#EFEFE7',
    color: '#666',
    fontSize: 11,
    fontWeight: 600,
    padding: '2px 7px',
    borderRadius: 10,
    minWidth: 18,
    textAlign: 'center',
  },
  tabCountActive: {
    background: '#1F4D3F',
    color: '#FAFAF7',
  },
  main: {
    maxWidth: 1100,
    margin: '0 auto',
    padding: '24px 20px',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
    gap: 12,
    marginBottom: 32,
  },
  statCard: {
    background: '#FFFFFF',
    border: '1px solid #EBEBE3',
    borderRadius: 14,
    padding: '18px 18px',
  },
  statCardAccent: {
    background: '#1F4D3F',
    border: '1px solid #1F4D3F',
  },
  statLabel: {
    fontSize: 12,
    color: '#888',
    marginBottom: 6,
    fontWeight: 500,
  },
  statValue: {
    fontSize: 28,
    fontWeight: 700,
    color: '#1F1F1F',
    letterSpacing: '-0.03em',
    fontFamily: '"Cormorant Garamond", "Georgia", serif',
  },
  statUnit: {
    fontSize: 13,
    fontWeight: 400,
    color: 'inherit',
    opacity: 0.5,
    marginLeft: 3,
    fontFamily: 'inherit',
  },
  section: {
    marginBottom: 36,
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: 700,
    margin: 0,
    letterSpacing: '-0.02em',
    color: '#1F1F1F',
  },
  linkBtn: {
    background: 'transparent',
    border: 'none',
    color: '#1F4D3F',
    fontSize: 13,
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    gap: 2,
    padding: 4,
  },
  pageHeader: {
    marginBottom: 24,
  },
  pageTitle: {
    fontSize: 26,
    fontWeight: 700,
    margin: '0 0 6px',
    letterSpacing: '-0.03em',
    color: '#1F1F1F',
    fontFamily: '"Cormorant Garamond", "Georgia", serif',
  },
  pageSubtitle: {
    fontSize: 13,
    color: '#888',
    margin: 0,
  },
  searchBar: {
    marginBottom: 14,
  },
  searchInputWrap: {
    position: 'relative',
  },
  searchIcon: {
    position: 'absolute',
    left: 14,
    top: '50%',
    transform: 'translateY(-50%)',
    color: '#999',
  },
  searchInput: {
    width: '100%',
    padding: '11px 14px 11px 40px',
    background: '#FFFFFF',
    border: '1px solid #EBEBE3',
    borderRadius: 10,
    fontSize: 14,
    color: '#1F1F1F',
    transition: 'border-color 0.15s ease',
  },
  categoryFilter: {
    display: 'flex',
    gap: 6,
    marginBottom: 24,
    flexWrap: 'wrap',
  },
  categoryChip: {
    padding: '6px 13px',
    background: '#FAFAF7',
    border: '1px solid #E5E5DD',
    borderRadius: 18,
    fontSize: 12.5,
    color: '#555',
    transition: 'all 0.15s ease',
  },
  monthSection: {
    marginBottom: 28,
  },
  monthHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    fontSize: 13,
    fontWeight: 600,
    color: '#555',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottom: '1px solid #EBEBE3',
  },
  monthCount: {
    fontSize: 11,
    color: '#999',
    fontWeight: 400,
    marginLeft: 'auto',
  },
  bookGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
    gap: 12,
  },
  bookCard: {
    background: '#FFFFFF',
    border: '1px solid #EBEBE3',
    borderRadius: 14,
    padding: 16,
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  bookCardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  categoryBadge: {
    display: 'inline-block',
    padding: '3px 10px',
    borderRadius: 6,
    fontSize: 11,
    fontWeight: 600,
    letterSpacing: '0.02em',
  },
  bookCardActions: {
    display: 'flex',
    gap: 2,
  },
  iconBtnSmall: {
    background: 'transparent',
    border: 'none',
    padding: 6,
    borderRadius: 6,
    color: '#999',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtn: {
    background: 'transparent',
    border: 'none',
    padding: 8,
    borderRadius: 8,
    color: '#666',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookTitle: {
    fontSize: 15,
    fontWeight: 700,
    margin: 0,
    color: '#1F1F1F',
    letterSpacing: '-0.02em',
    lineHeight: 1.35,
  },
  bookAuthor: {
    fontSize: 12.5,
    color: '#888',
    margin: 0,
  },
  progressSection: {
    marginTop: 4,
  },
  progressDisplay: {
    width: '100%',
    background: 'transparent',
    border: 'none',
    padding: 0,
    cursor: 'pointer',
    textAlign: 'left',
  },
  progressLabels: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: 6,
    fontSize: 12,
  },
  progressText: {
    color: '#666',
    fontWeight: 500,
  },
  progressPercent: {
    color: '#1F4D3F',
    fontWeight: 700,
  },
  progressBar: {
    height: 5,
    background: '#F0F0EB',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    background: '#1F4D3F',
    borderRadius: 3,
  },
  progressEdit: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
  },
  progressInput: {
    width: 70,
    padding: '6px 10px',
    border: '1px solid #1F4D3F',
    borderRadius: 6,
    fontSize: 13,
  },
  progressTotal: {
    fontSize: 12,
    color: '#888',
  },
  finishedDate: {
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    fontSize: 11.5,
    color: '#999',
    marginTop: 2,
  },
  reviewBtn: {
    marginTop: 'auto',
    background: '#FAFAF7',
    border: '1px solid #EBEBE3',
    borderRadius: 8,
    padding: '8px 12px',
    fontSize: 12,
    color: '#555',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    fontWeight: 500,
    transition: 'all 0.15s ease',
  },
  emptyState: {
    background: '#FFFFFF',
    border: '1px dashed #DCDCD0',
    borderRadius: 14,
    padding: '48px 24px',
    textAlign: 'center',
  },
  emptyIconWrap: {
    width: 56,
    height: 56,
    margin: '0 auto 14px',
    borderRadius: '50%',
    background: '#F5F5F0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: 600,
    margin: '0 0 6px',
    color: '#444',
  },
  emptyDesc: {
    fontSize: 13,
    color: '#999',
    margin: '0 0 18px',
  },
  emptyAction: {
    background: '#1F4D3F',
    color: '#FAFAF7',
    border: 'none',
    borderRadius: 10,
    padding: '10px 18px',
    fontSize: 13.5,
    fontWeight: 600,
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
  },
  reviewList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  reviewCard: {
    background: '#FFFFFF',
    border: '1px solid #EBEBE3',
    borderRadius: 14,
    padding: 20,
  },
  reviewHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 10,
  },
  reviewBookTitle: {
    fontSize: 16,
    fontWeight: 700,
    margin: '8px 0 2px',
    color: '#1F1F1F',
    letterSpacing: '-0.02em',
  },
  reviewBookAuthor: {
    fontSize: 12,
    color: '#888',
    margin: 0,
  },
  reviewActions: {
    display: 'flex',
    gap: 2,
    flexShrink: 0,
  },
  ratingRow: {
    display: 'flex',
    gap: 2,
    marginBottom: 10,
  },
  reviewTitle: {
    fontSize: 15,
    fontWeight: 600,
    margin: '8px 0 8px',
    color: '#333',
  },
  reviewContent: {
    fontSize: 13.5,
    lineHeight: 1.7,
    color: '#444',
    margin: 0,
    whiteSpace: 'pre-wrap',
  },
  reviewMeta: {
    fontSize: 11.5,
    color: '#AAA',
    marginTop: 14,
    paddingTop: 12,
    borderTop: '1px solid #F2F2EC',
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(20, 20, 18, 0.5)',
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'center',
    zIndex: 100,
    backdropFilter: 'blur(4px)',
    padding: 0,
  },
  modal: {
    background: '#FAFAF7',
    borderRadius: '20px 20px 0 0',
    width: '100%',
    maxWidth: 560,
    maxHeight: '92vh',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 -8px 40px rgba(0,0,0,0.15)',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '18px 20px',
    borderBottom: '1px solid #EBEBE3',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: 700,
    margin: 0,
    color: '#1F1F1F',
    letterSpacing: '-0.02em',
  },
  modalBody: {
    padding: '20px',
    overflow: 'auto',
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
  },
  modalFooter: {
    display: 'flex',
    gap: 8,
    padding: '14px 20px 18px',
    borderTop: '1px solid #EBEBE3',
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: 7,
    flex: 1,
  },
  fieldRow: {
    display: 'flex',
    gap: 12,
  },
  label: {
    fontSize: 12.5,
    fontWeight: 600,
    color: '#444',
    letterSpacing: '-0.01em',
  },
  required: {
    color: '#C44',
  },
  input: {
    padding: '11px 14px',
    background: '#FFFFFF',
    border: '1px solid #DDDCD2',
    borderRadius: 9,
    fontSize: 14,
    color: '#1F1F1F',
    transition: 'border-color 0.15s ease',
    width: '100%',
  },
  textarea: {
    resize: 'vertical',
    minHeight: 140,
    lineHeight: 1.6,
    fontFamily: 'inherit',
  },
  categoryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: 6,
  },
  categoryOption: {
    padding: '9px 6px',
    border: '1px solid #E5E5DD',
    borderRadius: 8,
    fontSize: 12.5,
    transition: 'all 0.15s ease',
    cursor: 'pointer',
  },
  statusGroup: {
    display: 'flex',
    gap: 8,
  },
  statusBtn: {
    flex: 1,
    padding: '10px 14px',
    background: '#FFFFFF',
    border: '1px solid #DDDCD2',
    borderRadius: 9,
    fontSize: 13.5,
    color: '#666',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    fontWeight: 500,
    transition: 'all 0.15s ease',
  },
  statusBtnActive: {
    background: '#1F4D3F',
    color: '#FAFAF7',
    borderColor: '#1F4D3F',
    fontWeight: 600,
  },
  starGroup: {
    display: 'flex',
    gap: 4,
  },
  starBtn: {
    background: 'transparent',
    border: 'none',
    padding: 4,
    borderRadius: 6,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedBook: {
    background: '#FFFFFF',
    border: '1px solid #EBEBE3',
    borderRadius: 10,
    padding: '12px 14px',
  },
  selectedBookLabel: {
    fontSize: 11,
    color: '#888',
    marginBottom: 4,
    fontWeight: 500,
  },
  selectedBookTitle: {
    fontSize: 15,
    fontWeight: 700,
    color: '#1F1F1F',
    letterSpacing: '-0.02em',
  },
  selectedBookAuthor: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  btnSecondary: {
    flex: 1,
    padding: '11px',
    background: '#FFFFFF',
    border: '1px solid #DDDCD2',
    borderRadius: 9,
    fontSize: 14,
    color: '#555',
    fontWeight: 500,
  },
  btnPrimary: {
    flex: 2,
    padding: '11px',
    background: '#1F4D3F',
    color: '#FAFAF7',
    border: 'none',
    borderRadius: 9,
    fontSize: 14,
    fontWeight: 600,
  },
};
