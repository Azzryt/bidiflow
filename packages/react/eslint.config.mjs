import parser from '@typescript-eslint/parser';

const logicalProperties = new Map([
  ['marginLeft', 'marginInlineStart'],
  ['paddingRight', 'paddingInlineEnd'],
  ['borderLeft', 'borderInlineStart'],
]);

function unwrapExpression(node) {
  switch (node.type) {
    case 'TSAsExpression':
    case 'TSNonNullExpression':
    case 'TSSatisfiesExpression':
      return unwrapExpression(node.expression);
    default:
      return node;
  }
}

function literalString(expression) {
  const node = unwrapExpression(expression);
  if (node.type === 'Literal' && typeof node.value === 'string') return node.value;
  if (node.type === 'TemplateLiteral' && node.expressions.length === 0) return node.quasis[0].value.cooked;
}

function* styleProperties(input) {
  const expression = unwrapExpression(input);
  switch (expression.type) {
    case 'ObjectExpression':
      for (const property of expression.properties) {
        if (property.type === 'SpreadElement') yield* styleProperties(property.argument);
        else yield property;
      }
      break;
    case 'ConditionalExpression':
      yield* styleProperties(expression.consequent);
      yield* styleProperties(expression.alternate);
      break;
    case 'LogicalExpression':
      if (expression.operator !== '&&') yield* styleProperties(expression.left);
      yield* styleProperties(expression.right);
      break;
  }
}

function isLtrCodeBlock(element) {
  if (element.name.name !== 'pre') return false;
  const direction = element.attributes.findLast(attribute =>
    attribute.type === 'JSXSpreadAttribute' || attribute.name.name === 'dir'
  );
  const value = direction?.type === 'JSXAttribute' ? direction.value : null;
  if (!value) return false;
  return literalString(value.type === 'JSXExpressionContainer' ? value.expression : value) === 'ltr';
}

const rule = {
  meta: {
    schema: [],
    messages: { logical: 'Use {{replacement}} for direction-aware inline styles.' },
  },
  create(context) {
    return {
      'JSXAttribute[name.name="style"]'(attribute) {
        if (attribute.value?.type !== 'JSXExpressionContainer' || isLtrCodeBlock(attribute.parent)) return;
        for (const property of styleProperties(attribute.value.expression)) {
          const key = !property.computed && property.key.type === 'Identifier'
            ? property.key.name : literalString(property.key);
          const replacement = key === 'textAlign' && literalString(property.value) === 'left'
            ? 'textAlign: "start"' : logicalProperties.get(key);
          if (replacement) context.report({ node: property, messageId: 'logical', data: { replacement } });
        }
      },
    };
  },
};

export default [{
  files: ['src/**/*.tsx'],
  languageOptions: { parser },
  plugins: { bidiflow: { rules: { 'logical-styles': rule } } },
  rules: { 'bidiflow/logical-styles': 'error' },
}];
