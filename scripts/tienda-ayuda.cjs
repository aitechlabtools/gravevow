// Las tiendas rotan (22/12): pone la partida en la primera tanda en la que la tienda abierta enseña el objeto.
module.exports = async (page, itemId) => {
  for (let e = 0; e < 14; e++) {
    if (await page.$(`[data-testid=shop-row-${itemId}]`)) return true;
    await page.evaluate((runs) => { const d = window.__GRAVEVOW__, pr = d.getState().profile; d.setState({ profile: { ...pr, questRuns: runs, shop: undefined } }); }, e * 3);
    await page.waitForTimeout(80);
  }
  return !!(await page.$(`[data-testid=shop-row-${itemId}]`));
};
