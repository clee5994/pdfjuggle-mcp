import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parsePages } from './pages.mjs';
test('ranges preserve requested order and deduplicate',()=>assert.deepEqual(parsePages('3,1-2,3',5),[2,0,1]));
test('invalid pages rejected',()=>{for(const s of ['0','6','3-1','1,,2','1.2','']) assert.throws(()=>parsePages(s,5));});
test('single page',()=>assert.deepEqual(parsePages(' 1 ',1),[0]));
