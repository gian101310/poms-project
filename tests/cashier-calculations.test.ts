import assert from "node:assert/strict";
import test from "node:test";
import { calculateCodTotal, calculateExpectedMoneyDrop, calculateStoredCodTotal } from "../lib/cashier-calculations";

test("returns the existing result when COD is zero", () => {
  assert.equal(calculateExpectedMoneyDrop({
    hikeCash: 100,
    instashopCod: 0,
    webCod: 0,
    phoneOrderCod: 0,
    cardTips: 10,
    expenses: 5,
  }), 85);
});

test("adds all COD channels before deductions", () => {
  assert.equal(calculateExpectedMoneyDrop({
    hikeCash: 100,
    instashopCod: 20,
    webCod: 30,
    phoneOrderCod: 40,
    cardTips: 10,
    expenses: 5,
  }), 175);
});

test("handles zero and decimal values", () => {
  assert.equal(calculateExpectedMoneyDrop({
    hikeCash: 100.25,
    instashopCod: 10.5,
    webCod: 0,
    phoneOrderCod: 0,
    cardTips: 5.25,
    expenses: 0.5,
  }), 105);
});

test("adds the approved COD channel example to the expected drop", () => {
  assert.equal(calculateCodTotal({
    instashopCod: 125,
    webCod: 75,
    phoneOrderCod: 50,
  }), 250);
  assert.equal(calculateExpectedMoneyDrop({
    hikeCash: 1000,
    instashopCod: 125,
    webCod: 75,
    phoneOrderCod: 50,
    cardTips: 40,
    expenses: 10,
  }), 1200);
});

test("treats missing stored COD values as zero in old reports", () => {
  assert.equal(calculateStoredCodTotal({
    instashop_cod: null,
    web_cod: undefined,
    phone_order_cod: "25.50",
  }), 25.5);
});
