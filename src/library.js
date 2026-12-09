function requiredText(value, label) {
  if (typeof value !== "string" || !value.trim()) {
    throw new TypeError(label + "을(를) 입력하세요.");
  }
  return value.trim();
}

export class Book {
  #id;
  #title;
  #topic;
  #history = [];

  constructor({ id, title, topic }) {
    this.#id = requiredText(id, "청구기호");
    this.#title = requiredText(title, "제목");
    this.#topic = requiredText(topic, "주제");
  }

  get id() { return this.#id; }
  get title() { return this.#title; }
  get topic() { return this.#topic; }
  get onLoan() { return this.#history.at(-1) === "borrow"; }
  get history() { return [...this.#history]; }

  borrow() {
    if (this.onLoan) return "already-on-loan";
    this.#history.push("borrow");
    return "borrowed";
  }

  returnBook() {
    if (!this.onLoan) return "already-on-shelf";
    this.#history.push("return");
    return "returned";
  }
}

export class Bookshelf {
  #books = new Map();
  #selected;

  constructor(items) {
    for (const item of items) {
      const book = new Book(item);
      if (this.#books.has(book.id)) throw new Error("중복 청구기호: " + book.id);
      this.#books.set(book.id, book);
    }
    if (!this.#books.size) throw new Error("서가에 책이 한 권 이상 필요합니다.");
    this.#selected = this.books[0];
  }

  get books() { return [...this.#books.values()]; }
  get selected() { return this.#selected; }

  select(id) {
    const next = this.#books.get(id);
    if (!next) throw new RangeError("없는 청구기호: " + id);
    this.#selected = next;
  }
}
