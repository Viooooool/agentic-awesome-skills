#!/usr/bin/env node
'use strict';

// Ask the same prompt to gpt-6-astra and kimi-k3 over OpenAI-compatible
// chat endpoints, and print both answers with timings.
//
// Usage:
//   node models-chat.js "your prompt"
//
// Environment:
//   ASTRA_BASE_URL  e.g. https://your-astra-gateway.example/v1   (required)
//   ASTRA_API_KEY   key for that endpoint                        (required)
//   ASTRA_MODEL     default: gpt-6-astra
//   K3_BASE_URL     default: https://api.moonshot.ai/v1
//   K3_API_KEY      Moonshot key (or MOONSHOT_API_KEY)           (required)
//   K3_MODEL        default: kimi-k3

const TARGETS = [
  {
    label: 'gpt-6-astra',
    baseUrl: process.env.ASTRA_BASE_URL,
    apiKey: process.env.ASTRA_API_KEY,
    model: process.env.ASTRA_MODEL || 'gpt-6-astra'
  },
  {
    label: 'kimi-k3',
    baseUrl: process.env.K3_BASE_URL || 'https://api.moonshot.ai/v1',
    apiKey: process.env.K3_API_KEY || process.env.MOONSHOT_API_KEY,
    model: process.env.K3_MODEL || 'kimi-k3'
  }
];

async function ask(target, prompt) {
  const started = Date.now();
  const res = await fetch(target.baseUrl.replace(/\/+$/, '') + '/chat/completions', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: 'Bearer ' + target.apiKey
    },
    body: JSON.stringify({
      model: target.model,
      messages: [{ role: 'user', content: prompt }]
    })
  });
  const ms = Date.now() - started;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error('HTTP ' + res.status + ': ' + (body.error && body.error.message ? body.error.message : JSON.stringify(body)));
  }
  const text = body.choices && body.choices[0] && body.choices[0].message ? body.choices[0].message.content : '';
  return { text, ms };
}

async function main() {
  const prompt = process.argv.slice(2).join(' ').trim();
  if (!prompt) {
    console.error('Usage: node models-chat.js "your prompt"');
    process.exit(1);
  }
  for (const target of TARGETS) {
    if (!target.baseUrl || !target.apiKey) {
      console.log('== ' + target.label + ' ==\nskipped (set ' +
        (target.label === 'kimi-k3' ? 'K3_API_KEY' : 'ASTRA_BASE_URL and ASTRA_API_KEY') + ')\n');
      continue;
    }
    try {
      const { text, ms } = await ask(target, prompt);
      console.log('== ' + target.label + ' (' + ms + ' ms) ==\n' + text + '\n');
    } catch (err) {
      console.log('== ' + target.label + ' ==\nerror: ' + err.message + '\n');
    }
  }
}

main();
