import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const versions = JSON.parse(readFileSync('versions.json','utf8'));
for (const key of Object.keys(versions)) {
  const folder = 'restored/' + key + '/dist/';
  const html = readFileSync(folder + 'index.html','utf8');
  for (const match of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)) {
    new vm.Script(match[1]);
  }
  if (key.startsWith('A')) new vm.Script(readFileSync(folder + 'street.js','utf8'));
  if (versions[key].module) {
    const bytes = key === 'A2' ? readFileSync(folder + 'grove.wasm') :
      Buffer.from(html.match(/atob\('([A-Za-z0-9+/=]+)'/)[1], 'base64');
    const {instance} = await WebAssembly.instantiate(bytes);
    const model = instance.exports;
    if (key === 'G1') {
      for (const task of [0,1,2]) for (let seed=1; seed<=100; seed++) {
        model.create(seed,task,task);
        model.train(16);
        assert.ok(model.score() >= 461);
        if (task) {
          model.create(seed,task,0);
          model.train(16);
          assert.ok(model.score() < 461);
        }
      }
    }
  }
  console.log(key, 'passed');
}
