export type CashDropInput = {
  hikeCash: number;
  instashopCod: number;
  webCod: number;
  phoneOrderCod: number;
  cardTips: number;
  expenses: number;
};

export type CodInput = Pick<CashDropInput, "instashopCod" | "webCod" | "phoneOrderCod">;
export type StoredCodInput = {
  instashop_cod?: number | string | null;
  web_cod?: number | string | null;
  phone_order_cod?: number | string | null;
};

export function calculateCodTotal({ instashopCod, webCod, phoneOrderCod }: CodInput) {
  return instashopCod + webCod + phoneOrderCod;
}

export function calculateStoredCodTotal({ instashop_cod, web_cod, phone_order_cod }: StoredCodInput) {
  return calculateCodTotal({
    instashopCod: Number(instashop_cod ?? 0),
    webCod: Number(web_cod ?? 0),
    phoneOrderCod: Number(phone_order_cod ?? 0),
  });
}

export function calculateExpectedMoneyDrop({
  hikeCash,
  instashopCod,
  webCod,
  phoneOrderCod,
  cardTips,
  expenses,
}: CashDropInput) {
  return hikeCash + calculateCodTotal({ instashopCod, webCod, phoneOrderCod }) - cardTips - expenses;
}
