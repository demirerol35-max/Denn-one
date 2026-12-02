import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../android/app/src/main/java/com/deenone/prayers/MainActivity.kt',import.meta.url),'utf8');
const callback=source.split('private fun oauthCallbackUrl(uri: Uri?): String? {')[1]?.split('override fun onNewIntent')[0];
test('Android OAuth callback validates authority, path and fragment',()=>{
 assert.ok(callback);
 assert.match(callback,/uri\.encodedAuthority != "auth"/);
 assert.match(callback,/uri\.encodedPath != "\/callback"/);
 assert.match(callback,/uri\.fragment != null/);
});
test('Android OAuth callback rejects duplicate and unknown parameters',()=>{
 assert.match(callback,/uri\.queryParameterNames\.any \{ it !in allowed \}/);
 assert.match(callback,/uri\.getQueryParameters\(it\)\.size != 1/);
 assert.match(callback,/code\.isNullOrBlank\(\)\) == \(error\.isNullOrBlank\(\)/);
 assert.match(callback,/https:\/\/demirerol35-max\.github\.io\/Denn-one\/vision\.html/);
 assert.doesNotMatch(callback,/"access_token"|"refresh_token"/);
});
