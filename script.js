const STORAGE_KEY = "cumalikizik_rezervasyonlar_v1";

const ROOM_IMAGES = {
  "Oda 1": "images/oda-1.jpg",
  "Oda 2": "images/oda-2.jpg",
  "Oda 3": "images/oda-3.jpg",
  "Oda 4": "images/oda-4.jpg",
  "Oda 5": "cumalikizik.jpg",
  "Oda 6": "cumalikizik.jpg"
};

const ROOMS = Object.keys(ROOM_IMAGES);

// Oda 1 ve 4 fiyatları ödevden; diğerleri örnek fiyattır
const ROOM_INFO = {
  "Oda 1": { tr: "Çift kişilik", en: "Double", price: 2200 },
  "Oda 2": { price: 2400 },
  "Oda 3": { price: 2600 },
  "Oda 4": { tr: "Aile (4 kişi)", en: "Family (4 people)", price: 3400 },
  "Oda 5": { price: 2800 },
  "Oda 6": { price: 3000 }
};

const DEFAULT_RESERVATIONS = [
  {
    id: 1,
    room: "Oda 1",
    guest: "Yılmaz ailesi",
    checkIn: "2026-11-07",
    checkOut: "2026-11-09",
    notes: "Kahvaltı dahil, çıkış saati 11:00"
  },
  {
    id: 2,
    room: "Oda 2",
    guest: "Kaya ailesi",
    checkIn: "2026-11-10",
    checkOut: "2026-11-13",
    notes: "Kahvaltı dahil, çıkış saati 11:00"
  },
  {
    id: 3,
    room: "Oda 3",
    guest: "Demir çifti",
    checkIn: "2026-11-05",
    checkOut: "2026-11-08",
    notes: "Kahvaltı dahil, çıkış saati 11:00"
  }
];

function loadReservations() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    saveReservations(DEFAULT_RESERVATIONS);
    return [...DEFAULT_RESERVATIONS];
  }
  try {
    return JSON.parse(saved);
  } catch {
    return [...DEFAULT_RESERVATIONS];
  }
}

function saveReservations(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

function hasOverlap(in1, out1, in2, out2) {
  return in1 < out2 && in2 < out1;
}

function findConflict(room, checkIn, checkOut, reservations) {
  return reservations.find(
    (r) => r.room === room && hasOverlap(checkIn, checkOut, r.checkIn, r.checkOut)
  );
}

const langEl = document.getElementById("dil-sec");
const t = (tr, en) => (langEl.checked ? en : tr);
const roomName = (room) => (langEl.checked ? room.replace("Oda", "Room") : room);
const DEFAULT_NOTE = "Kahvaltı dahil, çıkış saati 11:00";
const noteText = (note) =>
  !note || note === DEFAULT_NOTE ? t(DEFAULT_NOTE, "Breakfast included, check-out 11:00") : note;

function escapeHTML(value) {
  const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(value).replace(/[&<>"']/g, (c) => map[c]);
}

// Yerel saate göre YYYY-MM-DD (toISOString UTC'ye çevirdiği için kullanılmıyor)
function toDateString(date) {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}

function addDays(dateStr, days) {
  const date = new Date(dateStr + "T00:00:00");
  date.setDate(date.getDate() + days);
  return toDateString(date);
}

const today = () => toDateString(new Date());

function formatDateTR(dateStr) {
  const [y, m, d] = dateStr.split("-");
  return `${d}.${m}.${y}`;
}

let reservations = loadReservations();
let activeRoomFilter = "ALL";

const form = document.getElementById("reservationForm");
const roomEl = document.getElementById("room");
const guestEl = document.getElementById("guest");
const checkInEl = document.getElementById("checkIn");
const checkOutEl = document.getElementById("checkOut");
const notesEl = document.getElementById("notes");
const liveStatusEl = document.getElementById("liveStatus");
const btnSubmit = document.getElementById("btnSubmit");
const listEl = document.getElementById("reservationList");
const searchEl = document.getElementById("searchGuest");
const btnReset = document.getElementById("btnReset");
const availDateEl = document.getElementById("availDate");
const availSummaryEl = document.getElementById("availSummary");
const availListEl = document.getElementById("availList");
const filterLinks = document.querySelectorAll("#roomFilterList a");

function updateCounts() {
  document.getElementById("countAll").textContent = reservations.length;
  ROOMS.forEach((room, idx) => {
    const el = document.getElementById(`countOda${idx + 1}`);
    if (el) el.textContent = reservations.filter((r) => r.room === room).length;
  });
}

function setStatus(type, message) {
  liveStatusEl.className = `status-box status-${type}`;
  liveStatusEl.textContent = message;
  btnSubmit.disabled = type !== "ok";
}

function updateLiveCheck() {
  const room = roomEl.value;
  const checkIn = checkInEl.value;
  const checkOut = checkOutEl.value;

  if (!checkIn || !checkOut) {
    setStatus("neutral", t("Lütfen giriş ve çıkış tarihlerini seçin.", "Please select check-in and check-out dates."));
    return;
  }
  if (checkIn < today()) {
    setStatus("error", t("Hata: Giriş tarihi geçmişte olamaz.", "Error: Check-in cannot be in the past."));
    return;
  }
  if (checkIn >= checkOut) {
    setStatus("error", t("Hata: Çıkış tarihi, giriş tarihinden sonra olmalıdır.", "Error: Check-out must be after check-in."));
    return;
  }

  const conflict = findConflict(room, checkIn, checkOut, reservations);
  if (conflict) {
    const range = `${formatDateTR(conflict.checkIn)} – ${formatDateTR(conflict.checkOut)}`;
    setStatus("error", t(
      `Çakışma var! ${room} için ${conflict.guest} (${range}) ile kesişiyor.`,
      `Conflict! ${roomName(room)} overlaps with ${conflict.guest} (${range}).`
    ));
  } else {
    setStatus("ok", t(
      `Uygun! ${room} seçilen tarihlerde rezervasyona açık.`,
      `Available! ${roomName(room)} is free for the selected dates.`
    ));
  }
}

function priceText(room) {
  const info = ROOM_INFO[room];
  const price = `${info.price.toLocaleString(t("tr-TR", "en-US"))} TL/${t("gece", "night")}`;
  return info.tr ? `${t(info.tr, info.en)} · ${price}` : price;
}

function renderRoomCards() {
  document.querySelectorAll(".fiyat[data-oda]").forEach((el) => {
    el.textContent = priceText(el.dataset.oda);
  });
  document.querySelectorAll(".oda-durum[data-oda]").forEach((el) => {
    const next = reservations
      .filter((r) => r.room === el.dataset.oda && r.checkOut > today())
      .sort((a, b) => a.checkIn.localeCompare(b.checkIn))[0];
    el.textContent = next
      ? `${next.guest} (${formatDateTR(next.checkIn)} – ${formatDateTR(next.checkOut)})`
      : t("Yaklaşan rezervasyon yok", "No upcoming booking");
  });
}

// Bir oda, giriş günü dahil, çıkış günü hariç doludur
function renderAvailability() {
  const date = availDateEl.value;
  if (!date) {
    availSummaryEl.textContent = t("Bir tarih seçin.", "Pick a date.");
    availListEl.innerHTML = "";
    return;
  }
  let free = 0;
  availListEl.innerHTML = ROOMS.map((room) => {
    const booking = findConflict(room, date, addDays(date, 1), reservations);
    if (!booking) free++;
    return `
      <button type="button" class="doluluk-oda ${booking ? "dolu" : "bos"}" data-room="${room}" ${booking || date < today() ? "disabled" : ""}>
        <strong>${escapeHTML(roomName(room))}</strong>
        <span>${booking ? `${t("Dolu", "Booked")} · ${escapeHTML(booking.guest)}` : t("Boş", "Free")}</span>
        <small>${escapeHTML(priceText(room))}</small>
      </button>`;
  }).join("");
  availSummaryEl.textContent = t(
    `${formatDateTR(date)}: ${ROOMS.length} odadan ${free} tanesi boş.`,
    `${formatDateTR(date)}: ${free} of ${ROOMS.length} rooms free.`
  );
}

function renderList() {
  updateCounts();
  renderRoomCards();
  renderAvailability();
  const query = (searchEl.value || "").trim().toLocaleLowerCase("tr");
  const filtered = reservations.filter((r) => {
    const matchRoom = activeRoomFilter === "ALL" || r.room === activeRoomFilter;
    const matchGuest = !query || r.guest.toLocaleLowerCase("tr").includes(query) || r.room.toLocaleLowerCase("tr").includes(query) || roomName(r.room).toLocaleLowerCase("tr").includes(query);
    return matchRoom && matchGuest;
  });

  // Kaydı olmayan odalar da listede görünsün (oda filtresi ve aramaya uyar)
  const emptyCards = ROOMS.filter((room) => {
    const matchRoom = activeRoomFilter === "ALL" || room === activeRoomFilter;
    const matchQuery = !query || room.toLocaleLowerCase("tr").includes(query) || roomName(room).toLocaleLowerCase("tr").includes(query);
    return matchRoom && matchQuery && !reservations.some((r) => r.room === room);
  })
    .map((room) => `
        <article class="lot-kart">
          <div class="lot-gorsel">
            <img src="${ROOM_IMAGES[room]}" alt="${escapeHTML(roomName(room))}" />
          </div>
          <div class="lot-bilgi">
            <span class="lot-no">${escapeHTML(roomName(room))}</span>
            <h3>${t("Rezervasyon yok", "No reservation")}</h3>
            <p class="lot-aciklama">${escapeHTML(priceText(room))}</p>
          </div>
          <div class="lot-fiyat-alani">
            <button type="button" class="teklif-btn" onclick="bookRoom('${room}')">${t("Rezervasyon Yap", "Book Now")}</button>
          </div>
        </article>
      `)
    .join("");

  if (filtered.length === 0 && !emptyCards) {
    listEl.innerHTML = `<div class="form-karti">${t("Bu filtrede kayıtlı rezervasyon bulunmuyor.", "No reservations match this filter.")}</div>`;
    return;
  }

  listEl.innerHTML = filtered
    .slice()
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn))
    .map((r, idx) => {
      const imgSrc = ROOM_IMAGES[r.room] || "cumalikizik.jpg";
      return `
        <article class="lot-kart">
          <div class="lot-gorsel">
            <img src="${imgSrc}" alt="${escapeHTML(roomName(r.room))}" />
          </div>
          <div class="lot-bilgi">
            <span class="lot-no">${t("Kayıt", "Booking")} #${idx + 1} · ${escapeHTML(roomName(r.room))}</span>
            <h3>${escapeHTML(r.guest)}</h3>
            <p class="lot-aciklama">${escapeHTML(noteText(r.notes))}</p>
            <div class="lot-meta">
              <p><strong>${t("Tarih", "Dates")}:</strong> ${formatDateTR(r.checkIn)} – ${formatDateTR(r.checkOut)}</p>
            </div>
          </div>
          <div class="lot-fiyat-alani">
            <div class="fiyat-satir">
              <span>${t("Durum", "Status")}:</span>
              <strong class="vurgulu-fiyat">${t("Onaylı", "Confirmed")}</strong>
            </div>
            <button type="button" class="teklif-btn" onclick="duplicateReservation(${Number(r.id)})">${t("Çoğalt", "Duplicate")}</button>
            <button type="button" class="teklif-btn btn-sil" onclick="deleteReservation(${Number(r.id)})">${t("Sil", "Delete")}</button>
          </div>
        </article>
      `;
    })
    .join("") + emptyCards;
}

window.bookRoom = function (room) {
  roomEl.value = room;
  updateLiveCheck();
  form.scrollIntoView({ behavior: "smooth" });
  guestEl.focus({ preventScroll: true });
};

window.deleteReservation = function (id) {
  reservations = reservations.filter((r) => r.id !== id);
  saveReservations(reservations);
  renderList();
  updateLiveCheck();
};

window.duplicateReservation = function (id) {
  const src = reservations.find((r) => r.id === id);
  if (!src) return;
  roomEl.value = src.room;
  guestEl.value = src.guest;
  checkInEl.value = src.checkOut > today() ? src.checkOut : today();
  checkOutEl.value = addDays(checkInEl.value, 2);
  notesEl.value = src.notes || DEFAULT_NOTE;
  renderList();
  updateLiveCheck();
};

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const room = roomEl.value;
  const guest = guestEl.value.trim();
  const checkIn = checkInEl.value;
  const checkOut = checkOutEl.value;
  const notes = notesEl.value.trim();

  if (!guest || !checkIn || checkIn < today() || checkIn >= checkOut) return;
  if (findConflict(room, checkIn, checkOut, reservations)) return;

  reservations.push({
    id: Date.now(),
    room,
    guest,
    checkIn,
    checkOut,
    notes: notes || DEFAULT_NOTE
  });

  saveReservations(reservations);
  guestEl.value = "";
  notesEl.value = "";
  checkInEl.value = "";
  checkOutEl.value = "";
  renderList();
  setStatus("ok", t(
    `Kaydedildi: ${room}, ${guest}, ${formatDateTR(checkIn)} – ${formatDateTR(checkOut)}.`,
    `Saved: ${roomName(room)}, ${guest}, ${formatDateTR(checkIn)} – ${formatDateTR(checkOut)}.`
  ));
  btnSubmit.disabled = true;
});

availDateEl.addEventListener("input", renderAvailability);

// Boş odaya tıklayınca form o oda ve tarihle dolar
availListEl.addEventListener("click", (e) => {
  const card = e.target.closest(".doluluk-oda");
  if (!card) return;
  roomEl.value = card.dataset.room;
  checkInEl.value = availDateEl.value;
  checkOutEl.value = addDays(availDateEl.value, 1);
  updateLiveCheck();
  form.scrollIntoView({ behavior: "smooth" });
  guestEl.focus({ preventScroll: true });
});

filterLinks.forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    filterLinks.forEach((l) => l.classList.remove("aktif"));
    link.classList.add("aktif");
    activeRoomFilter = link.dataset.room;
    renderList();
  });
});

[roomEl, checkInEl, checkOutEl].forEach((el) => {
  el.addEventListener("input", updateLiveCheck);
  el.addEventListener("change", updateLiveCheck);
});

searchEl.addEventListener("input", renderList);

function applyLanguage() {
  document.documentElement.lang = t("tr", "en");
  searchEl.placeholder = t("Misafir ara...", "Search guest...");
  guestEl.placeholder = t("Örn: Yılmaz ailesi", "e.g. Yılmaz family");
  notesEl.placeholder = noteText("");
  [...roomEl.options].forEach((o) => (o.textContent = roomName(o.value)));
  document.querySelectorAll(".oda-adi").forEach((el) => {
    el.textContent = roomName(el.closest("a").dataset.room);
  });
  renderList();
  updateLiveCheck();
}

langEl.addEventListener("change", applyLanguage);

btnReset.addEventListener("click", () => {
  reservations = [...DEFAULT_RESERVATIONS];
  saveReservations(reservations);
  renderList();
  updateLiveCheck();
});

checkInEl.min = today();
checkOutEl.min = addDays(today(), 1);
checkInEl.value = today();
checkOutEl.value = addDays(today(), 2);
availDateEl.value = today();
applyLanguage();
