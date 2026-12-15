(() => {
  const statusEl = document.getElementById("dt-reviews-status");
  const carouselEl = document.getElementById("dt-reviews-carousel");
  const trackEl = document.getElementById("dt-reviews-track");
  const ratingEl = document.getElementById("dt-reviews-rating");
  const googleLinkEl = document.getElementById("dt-reviews-google-link");
  const prevButton = document.getElementById("dt-reviews-prev");
  const nextButton = document.getElementById("dt-reviews-next");

  if (!statusEl || !trackEl) return;

  let reviews = [];
  let activeIndex = 0;

  const makeElement = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };

  const makeSafeLink = (url, label, className) => {
    if (!url || !/^https:\/\/(www\.)?google\.com\//i.test(url) &&
        !/^https:\/\/maps\.google\.com\//i.test(url)) {
      return makeElement("span", className, label);
    }
    const link = makeElement("a", className, label);
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return link;
  };

  function renderReview() {
    if (!reviews.length) return;
    const review = reviews[activeIndex];
    trackEl.replaceChildren();

    const card = makeElement("article", "dt-review-card");
    const top = makeElement("div", "dt-review-card__top");

    if (review.author.photoUrl) {
      const avatar = makeElement("img", "dt-review-card__avatar");
      avatar.src = review.author.photoUrl;
      avatar.alt = `${review.author.name} profile`;
      avatar.loading = "lazy";
      top.appendChild(avatar);
    } else {
      const fallback = makeElement(
        "span",
        "dt-review-card__avatar-fallback",
        (review.author.name || "G").trim().charAt(0).toUpperCase()
      );
      fallback.setAttribute("aria-hidden", "true");
      top.appendChild(fallback);
    }

    const authorBlock = makeElement("div");
    authorBlock.appendChild(
      makeSafeLink(review.author.profileUrl, review.author.name, "dt-review-card__author")
    );
    authorBlock.appendChild(
      makeElement("span", "dt-review-card__date", review.relativeDate || "")
    );
    top.appendChild(authorBlock);
    card.appendChild(top);

    const stars = makeElement(
      "div",
      "dt-review-card__stars",
      "★".repeat(Math.max(0, Math.min(5, Math.round(review.rating)))) +
        "☆".repeat(5 - Math.max(0, Math.min(5, Math.round(review.rating))))
    );
    stars.setAttribute("aria-label", `${review.rating} out of 5 stars`);
    card.appendChild(stars);

    card.appendChild(makeElement("p", "dt-review-card__text", review.text || "No written comment."));
    card.appendChild(makeSafeLink(review.googleMapsUri, "View this review on Google Maps", "dt-review-card__source"));

    trackEl.appendChild(card);
    prevButton.disabled = reviews.length < 2;
    nextButton.disabled = reviews.length < 2;
  }

  function showError(message) {
    statusEl.hidden = false;
    statusEl.textContent = message;
    carouselEl.hidden = true;
  }

  prevButton.addEventListener("click", () => {
    activeIndex = (activeIndex - 1 + reviews.length) % reviews.length;
    renderReview();
  });

  nextButton.addEventListener("click", () => {
    activeIndex = (activeIndex + 1) % reviews.length;
    renderReview();
  });

  fetch("/api/google-reviews")
    .then((response) => {
      if (!response.ok) {
        return response.json().catch(() => ({})).then((body) => {
          throw new Error(body.error || "Google reviews are temporarily unavailable.");
        });
      }
      return response.json();
    })
    .then((data) => {
      const rating = Number(data.rating);
      ratingEl.textContent = Number.isFinite(rating)
        ? `${rating.toFixed(1)} / 5 · ${Number(data.totalRatings || 0).toLocaleString()} Google ratings`
        : "Google customer reviews";

      if (data.googleMapsUri) googleLinkEl.href = data.googleMapsUri;

      reviews = Array.isArray(data.reviews) ? data.reviews : [];
      if (!reviews.length) {
        showError("No written Google reviews were returned for this business yet. You can still view the Google Business Profile below.");
        return;
      }

      statusEl.hidden = true;
      carouselEl.hidden = false;
      renderReview();
    })
    .catch((error) => {
      console.error(error);
      showError("Google reviews could not be loaded right now. Please try again later.");
    });
})();
