# Ubuntu SADC ID — synthetic training demo

A small, offline browser demo for exercising fictional country-to-country training records. This package is a public code sample, not an identity system.

## Run locally

Open `index.html` in a modern browser. No server, account, build step, or third-party package is required. The temporary records exist only in the current page session and are cleared when the tab is closed or the **Clear training records** button is used.

## Run tests

Requires Node.js 20 or newer; no npm install is needed:

```sh
node --test
```

The test suite uses Node's built-in test runner and lightweight DOM/crypto mocks. GitHub Actions runs it on pushes and pull requests.

## Safety and scope

- **Demonstration only.** Generated codes and records are fictional and are not identity documents, proof of identity, border passes, travel permissions, or legal decisions.
- The page does not authenticate people or verify real identity, citizenship, documents, biometrics, or eligibility.
- Country selections are hypothetical examples, not evidence of a regional agreement, and do not imply SADC or government approval. This is an independent, unapproved training model.
- Do not enter real names, identity numbers, document images, or biometric data.
- This page has no network submission or backend. It keeps training records in in-memory JavaScript for the current page only; it does not use cookies, local storage, or a database.

## Countries

The dropdowns contain the 16 SADC member states represented in this training mock-up: Angola, Botswana, Comoros, Democratic Republic of the Congo, Eswatini, Lesotho, Madagascar, Malawi, Mauritius, Mozambique, Namibia, Seychelles, South Africa, Tanzania, Zambia, and Zimbabwe. This list is only a set of exercise options, not a claim about travel arrangements.
