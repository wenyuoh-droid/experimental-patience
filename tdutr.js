
import { BigNumber } from "./api/BigNumber";
import { FreeCost, ConstantCost, CustomCost } from "./api/Costs";
import { theory } from "./api/Theory";
import { Utils } from "./api/Utils";

var id = "s_and_p_theory";
var name = "S and P";
var description = "A theory based on s and p.";
var authors = "Custom";
var version = 8;

// =====================================
// CONFIGURATION
// =====================================

var S_PER_LEVEL = 0.01;
var P_PER_PURCHASE = 0.001;
var PERMANENT_S_BONUS = 0.05;

var upgradeDefinitions = [
    {
        cost: 0,
        multiplier: 1
    },
    {
        cost: 0.1,
        multiplier: 1.25
    },
    {
        cost: 0.15,
        multiplier: 1.5
    },
    {
        levels: [
            { cost: 0.2, multiplier: 1.4, pReward: 0.001 },
            { cost: 0.6, multiplier: 1.55, pReward: 0.001 },
            { cost: 2, multiplier: 1.75, pReward: 0.002 }
        ]
    }
];

// =====================================
// VARIABLES
// =====================================

var sCurrency;
var pCurrency;

var upgrades = [];
var skillUpgrade;

var maxS = BigNumber.ZERO;

// =====================================
// PRODUCTION
// =====================================

var getSRateForLevels = (levels, permanentLevel) => {
    if (levels[0] == 0)
        return BigNumber.ZERO;

    let rate =
        S_PER_LEVEL *
        (1 + PERMANENT_S_BONUS * permanentLevel);

    for (let i = 1; i < upgradeDefinitions.length; i++) {
        let definition = upgradeDefinitions[i];

        let level = levels[i];

        if (definition.levels) {
            level = Math.min(
                level,
                definition.levels.length
            );

            for (let j = 0; j < level; j++) {
                rate *= definition.levels[j].multiplier;
            }
        }
        else {
            rate *= Math.pow(definition.multiplier, level);
        }
    }

    return BigNumber.from(rate);
};

var getSRate = () => {
    return getSRateForLevels(
        upgrades.map(u => u.level),
        skillUpgrade.level
    );
};

// =====================================
// UPGRADE AVAILABILITY
// =====================================

var updateAvailability = () => {
    for (let i = 0; i < upgrades.length; i++) {
        upgrades[i].isAvailable =
            i == 0 || upgrades[i - 1].level > 0;
    }
};

// =====================================
// INITIALIZATION
// =====================================

var init = () => {
    sCurrency = theory.createCurrency("s", "s");
    pCurrency = theory.createCurrency("p", "p");

    // Permanent upgrade
    skillUpgrade = theory.createPermanentUpgrade(
        0,
        sCurrency,
        new ConstantCost(1)
    );

    skillUpgrade.maxLevel = 1;

    skillUpgrade.getDescription = (_) =>
        Utils.getMath("+5\\%\\text{ s gain}");

    skillUpgrade.getInfo = (amount) => {
        let oldBonus =
            1 + PERMANENT_S_BONUS * skillUpgrade.level;

        let newBonus =
            1 + PERMANENT_S_BONUS *
            Math.min(
                skillUpgrade.maxLevel,
                skillUpgrade.level + amount
            );

        return Utils.getMathTo(
            "s\\text{ gain}\\times" + oldBonus.toFixed(2),
            "s\\text{ gain}\\times" + newBonus.toFixed(2)
        );
    };

    // Regular upgrades
    for (let i = 0; i < upgradeDefinitions.length; i++) {
        let definition = upgradeDefinitions[i];

        let cost;

        if (i == 0) {
            cost = new FreeCost();
        }
        else if (definition.levels) {
            cost = new CustomCost((level) => {
                let safeLevel = Math.min(
                    Math.max(0, Math.floor(level)),
                    definition.levels.length - 1
                );

                return BigNumber.from(
                    definition.levels[safeLevel].cost
                );
            });
        }
        else {
            cost = new ConstantCost(definition.cost);
        }

        let upgrade = theory.createUpgrade(
            i,
            sCurrency,
            cost
        );

        upgrade.maxLevel = definition.levels
            ? definition.levels.length
            : 1;

        upgrade.isAvailable = i == 0;

        upgrade.getDescription = (_) => {
            if (i == 0) {
                return Utils.getMath(
                    "\\dot{s}=" + S_PER_LEVEL
                );
            }

            if (definition.levels) {
                return Utils.getMath(
                    "\\dot{s}\\times\\{1.4,1.55,1.75\\}"
                );
            }

            return Utils.getMath(
                "\\dot{s}\\times" + definition.multiplier
            );
        };

        upgrade.getInfo = (amount) => {
            let oldLevels = upgrades.map(u => u.level);
            let newLevels = oldLevels.slice();

            newLevels[i] = Math.min(
                upgrade.maxLevel,
                newLevels[i] + amount
            );

            let oldRate = getSRateForLevels(
                oldLevels,
                skillUpgrade.level
            );

            let newRate = getSRateForLevels(
                newLevels,
                skillUpgrade.level
            );

            return Utils.getMathTo(
                "\\dot{s}=" + oldRate.toString(4),
                "\\dot{s}=" + newRate.toString(4)
            );
        };

        upgrade.bought = (amount) => {
            let pReward = 0;

            if (definition.levels) {
                let firstBoughtLevel = Math.max(
                    0,
                    upgrade.level - amount
                );

                for (
                    let j = firstBoughtLevel;
                    j < upgrade.level;
                    j++
                ) {
                    if (definition.levels[j]) {
                        pReward +=
                            definition.levels[j].pReward;
                    }
                }
            }
            else {
                pReward = P_PER_PURCHASE * amount;
            }

            pCurrency.value += BigNumber.from(pReward);

            updateAvailability();

            theory.invalidatePrimaryEquation();
            theory.invalidateTertiaryEquation();
        };

        upgrades.push(upgrade);
    }

    updateAvailability();
};

// =====================================
// TICK
// =====================================

var tick = (elapsedTime, multiplier) => {
    let dt = BigNumber.from(
        elapsedTime * multiplier
    );

    sCurrency.value += dt * getSRate();

    maxS = maxS.max(sCurrency.value);
};

// =====================================
// EQUATIONS
// =====================================

var getPrimaryEquation = () =>
    "\\dot{s}=0.01(1+0.05l)" +
    "1.25^{u_2}" +
    "1.5^{u_3}" +
    "M_4(u_4)";

var getSecondaryEquation = () =>
    "T_{13}=\\max(s)";

var getTertiaryEquation = () =>
    "\\dot{s}=" + getSRate().toString(4) + "/s";

// =====================================
// THEORY CURRENCY
// =====================================

var getTau = () => maxS;

// =====================================
// PUBLICATION MULTIPLIER
// =====================================

var getPublicationMultiplier = (tau) =>
    tau.pow(0.1);

var getPublicationMultiplierFormula = (symbol) =>
    symbol + "^{0.1}";

// =====================================
// GRAPH
// =====================================

var get2DGraphValue = () =>
    sCurrency.value.sign *
    (BigNumber.ONE + sCurrency.value.abs())
        .log10()
        .toNumber();

// =====================================
// INTERNAL STATE
// =====================================

var getInternalState = () =>
    JSON.stringify({
        maxS: maxS.toBase64String()
    });

var setInternalState = (stateStr) => {
    if (stateStr) {
        let state = JSON.parse(stateStr);

        maxS =
            BigNumber.fromBase64String(state.maxS) ??
            maxS;
    }

    maxS = maxS.max(sCurrency.value);

    updateAvailability();
};

// =====================================
// PUBLICATION RESET
// =====================================

var postPublish = () => {
    maxS = BigNumber.ZERO;
};

// =====================================
// START
// =====================================

init();
