export type CashDropInput = {
  hikeCash: number;
  instashopCod: number;
  webCod: number;
  phoneOrderCod: number;
  cardTips: number;
  expenses: number;
};

export function calculateExpectedMoneyDrop({
  hikeCash,
  instashopCod,
  webCod,
  phoneOrderCod,
  cardTips,
  expenses,
}: CashDropInput) {
  return hikeCash + instashopCod + webCod + phoneOrderCod - cardTips - expenses;
}
