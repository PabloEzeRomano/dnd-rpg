export function rollDie(sides) {
  return Math.floor(Math.random() * sides) + 1;
}

export function rollDice(count, sides) {
  const rolls = [];
  for (let i = 0; i < count; i++) rolls.push(rollDie(sides));
  return rolls;
}

export function statModifier(score) {
  return Math.floor((score - 10) / 2);
}

export function roll20(modifier = 0) {
  const roll = rollDie(20);
  return {
    roll,
    modifier,
    total: roll + modifier,
    nat20: roll === 20,
    nat1: roll === 1,
  };
}

export function rollDamage(count, sides, modifier = 0) {
  const rolls = rollDice(count, sides);
  const sum = rolls.reduce((a, b) => a + b, 0);
  return { rolls, count, sides, modifier, total: Math.max(1, sum + modifier) };
}

export function rollInitiative(dexMod) {
  return rollDie(20) + dexMod;
}
