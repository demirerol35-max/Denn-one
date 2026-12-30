// Opens « Tous les outils sur une page » with the real buttons a user taps
// (Settings, then the complete page), so every original control is on screen.
module.exports=async function openAllTools(page){
 await page.locator('#recite-open-settings').click();
 await page.locator('#recite-open-all').click();
};
