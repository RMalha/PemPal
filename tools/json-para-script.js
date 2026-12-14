/* Dados prontos a escrever dentro de um <script> do pempal.html. O «<» vai como «\u003c» (para o JavaScript é o mesmo):
   assim um «</script>» que viesse no nome de um medicamento não fecha o script nem corre como código.
   Os dois separadores de linha (2028 e 2029) também, porque o programa troca as constantes linha a linha. */
const jsonParaScript = (v) => JSON.stringify(v).replace(/[<\u2028\u2029]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
module.exports = { jsonParaScript };
