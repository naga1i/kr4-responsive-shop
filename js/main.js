// ===============================
// Общая клиентская логика страниц: кнопка «Наверх», карусель отзывов и модальное окно быстрого заказа
// ===============================

(function () {
  const store = window.ElectroStore;
  if (!store) return;

  // 0. Мобильное меню-бургер в шапке
  const siteHeader = document.querySelector('.site-header');
  const navToggle = document.getElementById('nav-toggle');
  const siteNav = document.getElementById('site-nav');

  if (siteHeader && navToggle && siteNav) {
    const setMenuOpen = (open) => {
      siteHeader.classList.toggle('site-header--nav-open', open);
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? 'Закрыть меню навигации' : 'Открыть меню навигации');
    };

    navToggle.addEventListener('click', () => {
      const isOpen = siteHeader.classList.contains('site-header--nav-open');
      setMenuOpen(!isOpen);
    });

    siteNav.addEventListener('click', (event) => {
      if (event.target.closest('a')) setMenuOpen(false);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && siteHeader.classList.contains('site-header--nav-open')) {
        setMenuOpen(false);
        navToggle.focus();
      }
    });

    window.addEventListener(
      'resize',
      () => {
        if (window.innerWidth >= 960 && siteHeader.classList.contains('site-header--nav-open')) {
          setMenuOpen(false);
        }
      },
      { passive: true }
    );
  }

  // 0.5. Синхронизация кнопок «Избранное» на статических карточках и странице товара
  const syncStaticButtons = () => {
    document.querySelectorAll('.js-favorite-toggle[data-product-id]').forEach((btn) => {
      const id = Number(btn.dataset.productId);
      const active = store.isFavorite(id);
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
      const label = active ? 'Удалить из избранного' : 'Добавить в избранное';
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
      const textEl = btn.querySelector('.js-favorite-label');
      if (textEl) textEl.textContent = active ? 'В избранном' : 'В избранное';
    });

    document.querySelectorAll('.js-compare-toggle[data-product-id]').forEach((btn) => {
      const id = Number(btn.dataset.productId);
      const active = store.isCompared(id);
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
      const label = active ? 'Убрать из сравнения' : 'Добавить к сравнению';
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
      const textEl = btn.querySelector('.js-compare-label');
      if (textEl) textEl.textContent = active ? 'В сравнении' : 'Сравнить';
    });

    const cart = store.getCart();
    document.querySelectorAll('.js-add-cart[data-product-id]').forEach((btn) => {
      if (btn.disabled) return;
      const id = Number(btn.dataset.productId);
      const entry = cart.find((item) => item.productId === id);
      btn.textContent = entry ? `В корзине (${entry.qty})` : 'В корзину';
    });
  };

  document.addEventListener('click', (event) => {
    const favBtn = event.target.closest('.js-favorite-toggle[data-product-id]');
    if (favBtn) {
      event.preventDefault();
      store.toggleFavorite(Number(favBtn.dataset.productId));
      return;
    }

    const cmpBtn = event.target.closest('.js-compare-toggle[data-product-id]');
    if (cmpBtn) {
      event.preventDefault();
      store.toggleCompare(Number(cmpBtn.dataset.productId));
      return;
    }

    const cartBtn = event.target.closest('.js-add-cart[data-product-id]');
    if (cartBtn && !cartBtn.disabled) {
      event.preventDefault();
      const id = Number(cartBtn.dataset.productId);
      const exists = store.getCart().some((item) => item.productId === id);
      if (exists && window.openCartDrawer) {
        window.openCartDrawer();
      } else {
        store.addToCart(id, 1);
      }
    }
  });

  window.addEventListener('electrostore:change', syncStaticButtons);
  syncStaticButtons();

  // 0.6. Запуск Go-функций ценообразования и статуса через WebAssembly (go/pricing.go -> js/pricing.wasm)
  if (typeof window.Go === 'function' && typeof WebAssembly !== 'undefined') {
    const goRuntime = new window.Go();
    const runGoWasm = async () => {
      try {
        let result;
        if (WebAssembly.instantiateStreaming) {
          try {
            result = await WebAssembly.instantiateStreaming(fetch('js/pricing.wasm'), goRuntime.importObject);
          } catch {
            const resp = await fetch('js/pricing.wasm');
            const bytes = await resp.arrayBuffer();
            result = await WebAssembly.instantiate(bytes, goRuntime.importObject);
          }
        } else {
          const resp = await fetch('js/pricing.wasm');
          const bytes = await resp.arrayBuffer();
          result = await WebAssembly.instantiate(bytes, goRuntime.importObject);
        }
        goRuntime.run(result.instance);
      } catch (err) {
        console.warn('Go WebAssembly недоступен (откройте сайт по HTTP/HTTPS или на GitHub Pages):', err);
      }
    };
    runGoWasm();
  }

  // 1. Плавный возврат «Наверх» и блокировка прокрутки фона для <dialog>
  const scrollTopButton = document.getElementById('scroll-top');
  let pageScrollPosition = 0;

  const lockPageScroll = () => {
    pageScrollPosition = window.scrollY;
    document.body.style.top = `-${pageScrollPosition}px`;
    document.body.classList.add('page--locked');
  };

  const unlockPageScroll = () => {
    document.body.classList.remove('page--locked');
    document.body.style.top = '';
    window.scrollTo({ top: pageScrollPosition, behavior: 'instant' });
  };

  if (scrollTopButton) {
    const updateScrollTopButton = () => {
      scrollTopButton.hidden = window.scrollY < 280;
    };

    window.addEventListener('scroll', updateScrollTopButton, { passive: true });
    scrollTopButton.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    updateScrollTopButton();
  }

  // 2. Листаемая карусель отзывов на главной странице
  const reviewsList = document.getElementById('reviews-list');
  const reviewsPrev = document.getElementById('reviews-prev');
  const reviewsNext = document.getElementById('reviews-next');

  if (reviewsList && reviewsPrev && reviewsNext) {
    const updateReviewButtons = () => {
      const maxScroll = reviewsList.scrollWidth - reviewsList.clientWidth;
      reviewsPrev.disabled = reviewsList.scrollLeft <= 4;
      reviewsNext.disabled = reviewsList.scrollLeft >= maxScroll - 4;
    };

    const getScrollStep = () => {
      const firstCard = reviewsList.querySelector('.review-card');
      return firstCard ? firstCard.getBoundingClientRect().width + 20 : 360;
    };

    reviewsPrev.addEventListener('click', () => {
      reviewsList.scrollBy({ left: -getScrollStep(), behavior: 'smooth' });
    });

    reviewsNext.addEventListener('click', () => {
      reviewsList.scrollBy({ left: getScrollStep(), behavior: 'smooth' });
    });

    reviewsList.addEventListener('scroll', updateReviewButtons, { passive: true });
    window.addEventListener('resize', updateReviewButtons, { passive: true });

    // Подгрузка пользовательских отзывов и форма добавления нового отзыва
    const buildReviewCard = (rev) => {
      const article = document.createElement('article');
      article.className = 'review-card';

      const top = document.createElement('div');
      top.className = 'review-card__top';

      const authorEl = document.createElement('span');
      authorEl.className = 'review-card__author';
      authorEl.textContent = rev.author;

      const ratingEl = document.createElement('span');
      ratingEl.className = 'review-card__rating';
      ratingEl.setAttribute('aria-label', `Оценка ${rev.rating} из 5`);
      ratingEl.textContent = `${'★'.repeat(rev.rating)}${'☆'.repeat(5 - rev.rating)} ${rev.rating.toFixed(1)}`;

      top.appendChild(authorEl);
      top.appendChild(ratingEl);

      const meta = document.createElement('p');
      meta.className = 'review-card__meta';
      meta.textContent = `Покупка: ${rev.productName} • ${rev.date}`;

      const text = document.createElement('p');
      text.className = 'review-card__text';
      text.textContent = `«${rev.text}»`;

      article.appendChild(top);
      article.appendChild(meta);
      article.appendChild(text);
      return article;
    };

    const savedReviews = store.getUserReviews();
    for (let i = savedReviews.length - 1; i >= 0; i -= 1) {
      reviewsList.prepend(buildReviewCard(savedReviews[i]));
    }

    const reviewToggleBtn = document.getElementById('review-form-toggle');
    const reviewForm = document.getElementById('review-form');
    const reviewStatus = document.getElementById('review-form-status');

    if (reviewToggleBtn && reviewForm) {
      reviewToggleBtn.addEventListener('click', () => {
        const nextHidden = !reviewForm.hidden;
        reviewForm.hidden = nextHidden;
        reviewToggleBtn.setAttribute('aria-expanded', String(!nextHidden));
      });

      reviewForm.addEventListener('submit', (event) => {
        event.preventDefault();
        if (!reviewForm.checkValidity()) {
          reviewForm.reportValidity();
          return;
        }
        const author = document.getElementById('review-author')?.value || '';
        const productName = document.getElementById('review-product')?.value || '';
        const rating = Number(document.getElementById('review-rating')?.value || 5);
        const text = document.getElementById('review-text')?.value || '';

        const created = store.addUserReview({ author, productName, rating, text });
        if (created) {
          reviewsList.prepend(buildReviewCard(created));
          reviewsList.scrollTo({ left: 0, behavior: 'smooth' });
          reviewForm.reset();
          reviewForm.hidden = true;
          reviewToggleBtn.setAttribute('aria-expanded', 'false');
          if (reviewStatus) {
            reviewStatus.textContent = 'Спасибо! Ваш отзыв добавлен в ленту.';
            reviewStatus.hidden = false;
          }
          setTimeout(updateReviewButtons, 200);
        }
      });
    }

    updateReviewButtons();
  }

  // 3. Модальное окно быстрого заказа (<dialog id="order-dialog">) с возможностью списания бонусов
  const orderDialog = document.getElementById('order-dialog');
  const orderForm = document.getElementById('order-form');
  const closeDialogButton = document.getElementById('close-order-dialog');
  const closeDialogCross = document.getElementById('close-order-dialog-cross');
  const dialogProductName = document.getElementById('dialog-product-name');
  const quickProductSelect = document.getElementById('quick-product');
  const quickQtyInput = document.getElementById('order-qty');
  const bonusCheckbox = document.getElementById('order-use-bonuses');
  const bonusLabelText = document.getElementById('order-bonus-label');
  const bonusControls = document.getElementById('order-bonus-controls');
  const bonusRange = document.getElementById('order-bonus-range');
  const bonusAmount = document.getElementById('order-bonus-amount');
  const bonusMaxLabel = document.getElementById('order-bonus-max');
  const successMessage = document.getElementById('success-message');

  const getSelectedDialogBonuses = (maxRedeemable) => {
    if (!bonusCheckbox || !bonusCheckbox.checked || maxRedeemable <= 0) return 0;
    const raw = bonusAmount ? Number(bonusAmount.value) : maxRedeemable;
    return Math.max(0, Math.min(maxRedeemable, Number.isFinite(raw) ? raw : 0));
  };

  const refreshDialogPricing = (resetToMax = false) => {
    if (!quickProductSelect || !dialogProductName) return;
    const product = store.getProductById(Number(quickProductSelect.value));
    const qty = Math.max(1, Number(quickQtyInput ? quickQtyInput.value : 1));
    const subtotal = product.price * qty;
    const maxRedeemable = store.calcMaxRedeemable(subtotal);

    if (bonusCheckbox && bonusLabelText) {
      bonusCheckbox.disabled = maxRedeemable <= 0;
      if (maxRedeemable <= 0) bonusCheckbox.checked = false;
      const balance = Number(store.getProfile().bonusPoints) || 0;
      bonusLabelText.textContent =
        maxRedeemable > 0
          ? `Списать бонусы CoreClub (на счёте ${balance.toLocaleString('ru-RU')} Б, доступно до ${maxRedeemable.toLocaleString('ru-RU')} Б)`
          : 'На бонусном счёте нет доступных баллов';
    }

    if (bonusControls && bonusRange && bonusAmount) {
      const showControls = Boolean(bonusCheckbox && bonusCheckbox.checked && maxRedeemable > 0);
      bonusControls.hidden = !showControls;
      bonusRange.max = String(maxRedeemable);
      bonusAmount.max = String(maxRedeemable);
      if (bonusMaxLabel) {
        bonusMaxLabel.textContent = `${maxRedeemable.toLocaleString('ru-RU')} Б`;
      }
      if (showControls) {
        const nextVal = resetToMax
          ? maxRedeemable
          : Math.max(0, Math.min(maxRedeemable, Number(bonusAmount.value) || 0));
        bonusRange.value = String(nextVal);
        bonusAmount.value = String(nextVal);
      } else {
        bonusRange.value = '0';
        bonusAmount.value = '0';
      }
    }

    const used = getSelectedDialogBonuses(maxRedeemable);
    const finalPrice = Math.max(0, subtotal - used);
    dialogProductName.textContent =
      used > 0
        ? `Вы выбрали: ${product.name} — ${store.formatPrice(finalPrice)} (списано ${used} Б)`
        : `Вы выбрали: ${product.name} (${store.formatPrice(finalPrice)})`;
  };

  const openQuickOrder = (productIdentifier) => {
    if (!orderDialog || !orderForm) return;

    const product =
      typeof productIdentifier === 'number' || /^\d+$/.test(String(productIdentifier))
        ? store.getProductById(Number(productIdentifier))
        : store.getProductByName(productIdentifier);

    if (quickProductSelect && product) {
      quickProductSelect.value = String(product.id);
    }

    if (bonusCheckbox) {
      bonusCheckbox.checked = false;
    }

    const profile = store.getProfile();
    const nameInput = document.getElementById('order-name');
    const phoneInput = document.getElementById('order-phone');
    const emailInput = document.getElementById('order-email');
    if (nameInput && !nameInput.value) nameInput.value = profile.name || '';
    if (phoneInput && !phoneInput.value) phoneInput.value = profile.phone || '';
    if (emailInput && !emailInput.value) emailInput.value = profile.email || '';

    refreshDialogPricing();
    orderDialog.showModal();
    lockPageScroll();
  };

  window.openQuickOrderModal = openQuickOrder;

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('.js-quick-order');
    if (!trigger || trigger.disabled) return;
    event.preventDefault();
    const prod = trigger.dataset.productId || trigger.dataset.product || 1;
    openQuickOrder(prod);
  });

  if (orderDialog && orderForm) {
    if (quickProductSelect) quickProductSelect.addEventListener('change', () => refreshDialogPricing(false));
    if (quickQtyInput) quickQtyInput.addEventListener('input', () => refreshDialogPricing(false));
    if (bonusCheckbox) bonusCheckbox.addEventListener('change', () => refreshDialogPricing(true));

    if (bonusRange && bonusAmount) {
      bonusRange.addEventListener('input', () => {
        bonusAmount.value = bonusRange.value;
        refreshDialogPricing(false);
      });

      bonusAmount.addEventListener('input', () => {
        const maxVal = Number(bonusRange.max) || 0;
        const clamped = Math.max(0, Math.min(maxVal, Number(bonusAmount.value) || 0));
        bonusRange.value = String(clamped);
        refreshDialogPricing(false);
      });
    }

    if (closeDialogButton) {
      closeDialogButton.addEventListener('click', () => orderDialog.close());
    }

    if (closeDialogCross) {
      closeDialogCross.addEventListener('click', () => orderDialog.close());
    }

    orderDialog.addEventListener('click', (event) => {
      if (event.target === orderDialog) {
        orderDialog.close();
      }
    });

    orderDialog.addEventListener('close', unlockPageScroll);

    orderForm.addEventListener('reset', () => {
      Array.from(orderForm.elements).forEach((el) => el.removeAttribute('aria-invalid'));
      setTimeout(refreshDialogPricing, 0);
    });

    orderForm.addEventListener('submit', (event) => {
      event.preventDefault();

      const formElements = Array.from(orderForm.elements);
      formElements.forEach((el) => {
        if (el.willValidate) el.removeAttribute('aria-invalid');
      });

      if (!orderForm.checkValidity()) {
        formElements.forEach((el) => {
          if (el.willValidate && !el.checkValidity()) {
            el.setAttribute('aria-invalid', 'true');
          }
        });
        orderForm.reportValidity();
        return;
      }

      const chosenId = quickProductSelect ? Number(quickProductSelect.value) : 1;
      const product = store.getProductById(chosenId);
      const qty = Math.max(1, Number(quickQtyInput ? quickQtyInput.value : 1));
      const subtotal = product.price * qty;
      const maxRedeemable = store.calcMaxRedeemable(subtotal);
      const bonusesUsed = getSelectedDialogBonuses(maxRedeemable);
      const deliverySelect = document.getElementById('order-delivery');
      const deliveryLabel = deliverySelect
        ? deliverySelect.options[deliverySelect.selectedIndex].text
        : 'Самовывоз из шоурума';

      const { order, bonusEarned } = store.addOrder({
        productName: qty > 1 ? `${product.name} × ${qty} шт.` : product.name,
        addons: [],
        delivery: deliveryLabel,
        total: Math.max(0, subtotal - bonusesUsed),
        bonusesUsed,
      });

      if (successMessage) {
        const spentText = bonusesUsed > 0 ? ` Списано <strong>${bonusesUsed} Б</strong>.` : '';
        successMessage.innerHTML = `<strong>Заказ #${order.orderNumber} успешно оформлен!</strong>${spentText} Начислено <strong>+${bonusEarned} Б (1%)</strong> в <a href="account.html">Личном кабинете</a>.`;
        successMessage.hidden = false;
      }

      orderForm.reset();
      orderDialog.close();
    });
  }
})();
