// Testes das conversões. Rode na raiz do projeto com: node --test
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// app.js é um script de página: aqui ele roda com um document mínimo
const elemento = () => ({ value: "", addEventListener() {}, classList: { add() {}, remove() {} } });
const contexto = vm.createContext({
  TextEncoder,
  TextDecoder,
  document: { getElementById: elemento, addEventListener() {} },
});
const codigo = fs.readFileSync(path.join(__dirname, "..", "assets", "app.js"), "utf8");
vm.runInContext(codigo, contexto);
const { asciiToHex, hexToAscii } = contexto;

function assertTexto(hex, esperado) {
  const res = hexToAscii(hex);
  assert.equal(res.ok, true, res.error);
  assert.equal(res.text, esperado);
}

function assertErro(hex, mensagem) {
  const res = hexToAscii(hex);
  assert.equal(res.ok, false);
  assert.match(res.error, mensagem);
}

test("texto com acentos e emoji vira hex em UTF-8", () => {
  assert.equal(asciiToHex("Olá", {}), "4f6cc3a1");
  assert.equal(asciiToHex("👋", {}), "f09f918b");
});

test("opções de maiúsculas e separador", () => {
  assert.equal(asciiToHex("Olá", { uppercase: true, separator: " " }), "4F 6C C3 A1");
  assert.equal(asciiToHex("Olá", { separator: ":" }), "4f:6c:c3:a1");
});

test("hex com acentos e emoji volta ao texto", () => {
  assertTexto("4f6cc3a1", "Olá");
  assertTexto("F09F918B", "👋");
});

test("aceita 0x, espaços, quebras de linha e dois-pontos", () => {
  assertTexto("0x4f 0X6c", "Ol");
  assertTexto("4f:6c\nc3\ta1", "Olá");
});

test("entrada vazia devolve texto vazio", () => {
  assertTexto("", "");
  assertTexto(" \n", "");
});

test("ida e volta preserva o texto", () => {
  const texto = "Olá, mundo! 👋 ação";
  assertTexto(asciiToHex(texto, { uppercase: true, separator: ":" }), texto);
});

test("acusa caracteres não hexadecimais", () => {
  assertErro("zz4f", /não-hexadecimais/);
  assertErro("4g", /não-hexadecimais/);
});

test("acusa quantidade ímpar de dígitos", () => {
  assertErro("4f6", /par/);
});

test("acusa sequência UTF-8 inválida", () => {
  assertErro("ff", /UTF-8 inválida/);
  assertErro("c3", /UTF-8 inválida/);
});
