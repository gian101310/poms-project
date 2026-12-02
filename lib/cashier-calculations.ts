export type CashDropInput = {
  hikeCash: number;
  instashopCod: number;
  webCod: number;
  phoneOrderCod: number;
  cardTips: number;
  expenses: number;
};

export type CodInput = Pick<CashDropInput, "instashopCod" | "webCod" | "phoneOrderCod">;

export function calculateCodTotal({ instashopCod, webCod, phoneOrderCod }: CodInput) {
  return instashopCod + webCod + phoneOrderCod;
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
