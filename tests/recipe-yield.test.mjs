import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {servingsOf} from '../custom_components/haushalt_planer/static/recipe-yield.js';

test('servings are read the same way as in the backend',()=>{
 for(const [recipe,expected] of JSON.parse(readFileSync(new URL('./fixtures/recipe-yield.json',import.meta.url),'utf8')))assert.equal(servingsOf(recipe),expected,JSON.stringify(recipe));
});
