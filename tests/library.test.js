import test from "node:test";
import assert from "node:assert/strict";
import { Book, Bookshelf } from "../src/library.js";
import { catalog } from "../src/catalog.js";

test("대출과 반납을 순서대로 기록하고 재대출할 수 있다", () => {
  const book = new Book(catalog[0]);
  assert.equal(book.onLoan, false);
  assert.equal(book.borrow(), "borrowed");
  assert.equal(book.onLoan, true);
  assert.equal(book.returnBook(), "returned");
  assert.equal(book.onLoan, false);
  assert.equal(book.borrow(), "borrowed");
  assert.deepEqual(book.history, ["borrow", "return", "borrow"]);
});

test("서가의 책을 반납하거나 대출 중인 책을 빌려도 상태와 기록이 유지된다", () => {
  const book = new Book(catalog[0]);
  assert.equal(book.returnBook(), "already-on-shelf");
  assert.deepEqual(book.history, []);
  book.borrow();
  assert.equal(book.borrow(), "already-on-loan");
  assert.equal(book.onLoan, true);
  assert.deepEqual(book.history, ["borrow"]);
});

test("선택을 바꾸어도 두 책의 상태는 독립적이다", () => {
  const shelf = new Bookshelf(catalog);
  const first = shelf.selected;
  first.borrow();
  shelf.select("CS-02");
  assert.equal(shelf.selected.onLoan, false);
  assert.deepEqual(shelf.selected.history, []);
  shelf.selected.borrow();
  shelf.select(first.id);
  assert.equal(shelf.selected, first);
  first.returnBook();
  shelf.select("CS-02");
  assert.equal(shelf.selected.onLoan, true);
  assert.deepEqual(shelf.selected.history, ["borrow"]);
});

test("없는 청구기호를 선택해도 선택과 기록이 유지된다", () => {
  const shelf = new Bookshelf(catalog);
  const first = shelf.selected;
  first.borrow();
  assert.throws(() => shelf.select("CS-99"), RangeError);
  assert.equal(shelf.selected, first);
  assert.deepEqual(first.history, ["borrow"]);
});

test("화면에서 받은 목록과 기록 사본을 바꿔도 원본은 보존된다", () => {
  const shelf = new Bookshelf(catalog);
  const book = shelf.selected;
  book.borrow();
  book.returnBook();
  book.history.reverse().pop();
  shelf.books.pop();
  assert.deepEqual(book.history, ["borrow", "return"]);
  assert.equal(book.onLoan, false);
  assert.equal(shelf.books.length, catalog.length);
});

test("빈 목록, 빈 제목, 중복 청구기호를 거부한다", () => {
  assert.throws(() => new Bookshelf([]), /한 권/);
  assert.throws(() => new Book({ ...catalog[0], title: "  " }), TypeError);
  assert.throws(() => new Bookshelf([catalog[0], catalog[0]]), /중복/);
});

test("목록에 네 번째 책을 추가하면 같은 선택·대출·반납 규칙을 쓴다", () => {
  const fourth = { id: "CS-04", title: "테스트 노트", topic: "확장 확인" };
  const shelf = new Bookshelf([...catalog, fourth]);
  assert.equal(shelf.books.length, 4);
  shelf.select("CS-04");
  assert.equal(shelf.selected.borrow(), "borrowed");
  assert.equal(shelf.selected.borrow(), "already-on-loan");
  assert.equal(shelf.selected.returnBook(), "returned");
  assert.deepEqual(shelf.selected.history, ["borrow", "return"]);
  assert.deepEqual(shelf.books[0].history, []);
});
