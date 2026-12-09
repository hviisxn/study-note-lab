import { Bookshelf } from "./library.js";
import { catalog } from "./catalog.js";

const messages = {
  borrowed: "대출했습니다. 빌리기를 한 번 더 눌러 보세요.",
  returned: "반납했습니다. 다시 빌릴 수 있어요.",
  "already-on-loan": "대출 거절 · 이미 대출 중인 책입니다. 먼저 반납해 주세요.",
  "already-on-shelf": "반납 거절 · 서가에 있는 책입니다. 먼저 빌려 주세요.",
};

function label(text, className) {
  const span = document.createElement("span");
  span.textContent = text;
  span.className = className;
  return span;
}

class LoanDesk {
  #shelf;
  #buttons = new Map();
  #ui;

  constructor(shelf, root) {
    this.#shelf = shelf;
    this.#ui = Object.fromEntries(
      Array.from(root.querySelectorAll("[id]"), element => [element.id, element])
    );
    for (const book of shelf.books) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "spine";
      const status = label("", "spine-state");
      button.append(label(book.id, "spine-code"), label(book.title, "spine-title"), status);
      button.addEventListener("click", () => {
        shelf.select(book.id);
        this.render(book.title + " 선택 · 대출 카드를 확인하세요.");
      });
      this.#buttons.set(book.id, { button, status });
      this.#ui.shelf.append(button);
    }
    this.#ui.borrow.addEventListener("click", () => this.render(messages[shelf.selected.borrow()]));
    this.#ui["give-back"].addEventListener("click", () => this.render(messages[shelf.selected.returnBook()]));
    this.render("이 책은 서가에 있습니다. 빌리기를 눌러 보세요.");
  }

  render(message) {
    const ui = this.#ui;
    const selected = this.#shelf.selected;
    const books = this.#shelf.books;
    for (const book of books) {
      const { button, status } = this.#buttons.get(book.id);
      button.setAttribute("aria-pressed", String(book === selected));
      status.textContent = book.onLoan ? "대출 중" : "대출 가능";
    }
    const available = books.filter(book => !book.onLoan).length;
    ui.stock.textContent = "대출 가능 " + available + " / " + books.length;
    ui["book-id"].textContent = selected.id;
    ui["book-title"].textContent = selected.title;
    ui.status.textContent = selected.onLoan ? "대출 중" : "대출 가능";
    ui.status.classList.toggle("on-loan", selected.onLoan);
    ui.topic.textContent = selected.topic;
    ui.result.textContent = message;
    const events = selected.history;
    ui.count.textContent = events.length + "건";
    ui.empty.hidden = events.length > 0;
    ui.history.replaceChildren(...events.reverse().map((event, index) => {
      const row = document.createElement("li");
      const number = String(events.length - index).padStart(2, "0");
      row.append(label(number, "seq"), label(event === "borrow" ? "대출" : "반납", "event"),
        label(event === "borrow" ? "대출 가능 → 대출 중" : "대출 중 → 대출 가능", "transition"));
      return row;
    }));
  }
}

new LoanDesk(new Bookshelf(catalog), document.querySelector("main"));
