import assert from 'node:assert/strict';
import {recipeOptions,selectRecipeMaterials} from '../apps/api/dist/request-material-selection.js';
import {requestRecipeIssues} from '../apps/api/dist/request-recipe-issues.js';
const recipe={rec_Guid:'{CA608708-C590-4732-A38C-D3C8646AC530}',rec_satirno:0,rec_tuketim_kod:'B-S705-Ø8,7',rec_anamiktar:2,rec_tuketim_miktar:0.10307698,rec_tuketim_birim:1,rec_alt_tukkod1:'B-S705-Ø8,8',rec_alt_1_katsayi:0.05273009,rec_alt_tukbirim1:1,rec_anabirim:1,rec_anatipi:0,rec_cinsi:0,rec_tuketim_tur:0,rec_uretim_tuketim:0,rec_fireyuzde:0,rec_PlanlamaTipi:0,rec_eklenme_sarti:0};
const group=recipeOptions([recipe])[0],select=option=>[{recipeId:group.recipeId,option}];
assert.throws(()=>selectRecipeMaterials([recipe]),/hammaddeyi seçin/);
for(const [option,expected,code] of [[0,0.05153849,'B-S705-Ø8,7'],[1,0.05273009,'B-S705-Ø8,8']]){
 const effective=selectRecipeMaterials([recipe],select(option))[0];
 assert.equal(effective.rec_tuketim_kod,code);
 assert(Math.abs(effective.rec_tuketim_miktar/effective.rec_anamiktar-expected)<1e-12);
 assert(Math.abs(420*effective.rec_tuketim_miktar/effective.rec_anamiktar-420*expected)<1e-10);
 assert.deepEqual(requestRecipeIssues('BL',[effective]),[]);
}
assert.equal(recipe.rec_alt_tukkod1,'B-S705-Ø8,8'); // Source recipe stays unchanged.
assert.throws(()=>selectRecipeMaterials([recipe],[...select(0),...select(1)]),/eşleşmiyor/);
assert.throws(()=>selectRecipeMaterials([recipe],select(5)),/eşleşmiyor/);
assert.throws(()=>selectRecipeMaterials([{...recipe,rec_alt_1_katsayi:0}],select(1)),/pozitif/);
assert.throws(()=>selectRecipeMaterials([{...recipe,rec_alt_tukbirim1:2}],select(1)),/birinci stok/);
assert(requestRecipeIssues('BL',selectRecipeMaterials([{...recipe,rec_fireyuzde:5}],select(1)))[0].includes('fire'));
console.log('PASS: açık seçim, alternatifin kendi kg/adet miktarı (ana miktarı 2 olsa da), 420 adet toplamı, kaynak korunması, geçersiz/tekrarlı seçim ve diğer reçete kontrolleri.');
