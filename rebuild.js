(function marketRunRebuild() {
  const clampValue = (value, min, max) => Math.max(min, Math.min(max, value));
  const average = (values) =>
    values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;

  const catalog = items.map((item) => ({
    name: item.name,
    base: item.base,
    baseRisk: item.risk,
  }));

  const cityShort = {
    "New York": "New York",
    Chicago: "Chicago",
    Miami: "Miami",
    "Los Angeles": "Los Angeles",
    Atlanta: "Atlanta",
  };

  cityBg["New York"] = "New York Street.png";
  cityBg.Chicago = "chicago_street.png";
  cityBg.Miami = "miami_neon.png";
  cityBg["Los Angeles"] = "la_sunset.png";
  cityBg.Atlanta = "atlanta_street.png";

  cities.forEach((cityName) => {
    storageBg[cityName] = cityBg[cityName];
  });

  sceneBg.travel = "New York Alley.png";
  sceneBg.police = "New York Alley.png";
  sceneBg.hospital = "New York Street.png";
  ASSETS.comedian = "The Comedian.png";

  let lastEventDay = -99;
  let lastEventRollDay = -99;
  // Optional 7–11 street dice. Only fictional Market Run cash is involved.
  let lastDiceWeek = 0;
  let dicePoint = 0;
  const diceStake = 100;
  const diceWeek = () => Math.floor((day-1)/7)+1;
  window.donnieStreetDice = {
    point: () => dicePoint,
    stake: diceStake,
    available: () => !gameEnded && document.getElementById('startScreen')?.style.display === 'none' && (dicePoint>0 || (diceWeek()>lastDiceWeek && cash>=diceStake)),
    unavailableReason: () => diceWeek()<=lastDiceWeek ? 'Dice played this week' : 'Need $100 game cash',
    roll: () => {
      if (!window.donnieStreetDice.available()) return null;
      const priorPoint = dicePoint;
      if (!priorPoint) { cash -= diceStake; lastDiceWeek = diceWeek(); }
      const a = rand(1,6), b = rand(1,6), total = a+b;
      let outcome='point', result='';
      if (!priorPoint) {
        if (total===7 || total===11) outcome='win';
        else if ([2,3,12].includes(total)) outcome='loss';
        else { dicePoint=total; result='Point '+total+'. Roll it again before a 7.'; }
      } else if (total===priorPoint) outcome='win';
      else if (total===7) outcome='loss';
      else result='Point '+priorPoint+' still stands. Roll again.';
      if (outcome!=='point') {
        dicePoint=0; lastDiceWeek=diceWeek();
        if(outcome==='win'){cash+=diceStake*2;result='YOU WIN! +'+money(diceStake)+' profit.';}
        else result='YOU LOSE. −'+money(diceStake)+' game cash.';
      }
      log('Donnie 7–11: '+a+' + '+b+' = '+total+'. '+result, outcome==='win'?'good':outcome==='loss'?'bad':'info');
      saveGame(false);
      return {a,b,total,outcome,result,point:dicePoint};
    }
  };
  let beta = freshBeta();
  let comicUnlocked = 0;
  let comicLastUnlockDay = -99;
  // Optional collection fields extend the same v3 save; older saves start at the cover.
  window.marketComicProgress = {
    getUnlocked: () => comicUnlocked,
    unlockEncounter: (lastPublishedPage) => {
      const screen = document.getElementById('startScreen');
      const lastPage = Math.max(0, Math.floor(Number(lastPublishedPage) || 0));
      if (gameEnded || !screen || screen.style.display !== 'none' || comicLastUnlockDay === day || comicUnlocked >= lastPage) return null;
      comicLastUnlockDay = day;
      comicUnlocked += 1;
      log('Street comic: Page ' + comicUnlocked + ' unlocked.', 'good');
      saveGame(false);
      return comicUnlocked;
    }
  };
  const clearRunWithComic = clearSavedGame;
  clearSavedGame = function () { beta = freshBeta(); lastDiceWeek = 0; dicePoint = 0; comicUnlocked = 0; comicLastUnlockDay = -99; return clearRunWithComic(); };

  const MARKET_MAN_ASSET = "market_man.png";
  let lastMarketManDay = -99;
  let nextMarketManDay = day + rand(6, 10);
  let marketManPendingTip = null;
  let marketManRouteLock = null;
  let marketManDealOffer = null;

  function marketAnchor(cityName, itemName) {
    const entry = catalog.find((item) => item.name === itemName);
    const bias = cityBias[cityName]?.[itemName] || 1;
    return Math.max(25, Math.round((entry?.base || 100) * bias));
  }

  function createMarketState(cityName, entry) {
    const anchor = marketAnchor(cityName, entry.name);
    const history = [];
    let price = anchor * (0.95 + Math.random() * 0.1);
    let momentum = (Math.random() - 0.5) * (0.008 + entry.baseRisk * 0.004);

    for (let index = 0; index < 10; index += 1) {
      const noise = (Math.random() - 0.5) * (0.012 + entry.baseRisk * 0.004);
      price = Math.max(25, price * (1 + momentum + noise));
      history.push(Math.round(price));
      momentum = momentum * 0.72 + (Math.random() - 0.5) * 0.008;
    }

    return {
      price: history[history.length - 1],
      last: history[history.length - 2],
      history,
      momentum,
    };
  }

  function normalizeState(cityName, entry, input) {
    const fresh = createMarketState(cityName, entry);
    if (!input || typeof input !== "object") return fresh;

    const history = Array.isArray(input.history)
      ? input.history
          .map((value) => Math.max(25, Math.round(Number(value) || 0)))
          .filter(Boolean)
          .slice(-10)
      : [];

    while (history.length < 4) history.unshift(fresh.history[history.length] || fresh.price);

    const price = Math.max(
      25,
      Math.round(Number(input.price) || history[history.length - 1] || fresh.price),
    );
    history[history.length - 1] = price;

    return {
      price,
      last: Math.max(
        25,
        Math.round(Number(input.last) || history[history.length - 2] || price),
      ),
      history,
      momentum: clampValue(Number(input.momentum) || 0, -0.12, 0.12),
    };
  }

  function hydrateLedger(input) {
    const ledger = {};
    cities.forEach((cityName) => {
      ledger[cityName] = {};
      catalog.forEach((entry) => {
        ledger[cityName][entry.name] = normalizeState(
          cityName,
          entry,
          input?.[cityName]?.[entry.name],
        );
      });
    });
    return ledger;
  }

  let marketLedger = hydrateLedger(null);

  function analyticsFromHistory(history) {
    const values = history.map(Number).filter(Number.isFinite);
    if (values.length < 2) {
      return {
        risk: 1,
        label: "Stable",
        className: "flat",
        direction: 0,
        periodPct: 0,
        dayPct: 0,
        low: values[0] || 0,
        high: values[0] || 0,
      };
    }

    const returns = [];
    for (let index = 1; index < values.length; index += 1) {
      const previous = Math.max(1, values[index - 1]);
      returns.push(((values[index] - previous) / previous) * 100);
    }

    const recentValues = values.slice(-4);
    const recentReturns = [];
    for (let index = 1; index < recentValues.length; index += 1) {
      const previous = Math.max(1, recentValues[index - 1]);
      recentReturns.push(((recentValues[index] - previous) / previous) * 100);
    }

    const low = Math.min(...values);
    const high = Math.max(...values);
    const rangePct = ((high - low) / Math.max(1, average(values))) * 100;
    const averageSwing = average(returns.map((value) => Math.abs(value)));
    const risk = clampValue(Math.round(1 + averageSwing / 2.6 + rangePct / 17), 1, 5);
    const periodPct =
      ((values[values.length - 1] - recentValues[0]) / Math.max(1, recentValues[0])) * 100;
    const dayPct = returns[returns.length - 1] || 0;
    const upSteps = recentReturns.filter((value) => value > 0.45).length;
    const downSteps = recentReturns.filter((value) => value < -0.45).length;
    const flatSteps = recentReturns.length - upSteps - downSteps;

    if (upSteps === recentReturns.length && periodPct >= 9) {
      return { risk, label: "Surging", className: "up", direction: 2, periodPct, dayPct, low, high };
    }
    if (upSteps >= 2 && downSteps === 0 && periodPct >= 2) {
      return { risk, label: "Rising", className: "up", direction: 1, periodPct, dayPct, low, high };
    }
    if (downSteps === recentReturns.length && periodPct <= -9) {
      return { risk, label: "Crash", className: "down", direction: -2, periodPct, dayPct, low, high };
    }
    if (downSteps >= 2 && upSteps === 0 && periodPct <= -2) {
      return { risk, label: "Falling", className: "down", direction: -1, periodPct, dayPct, low, high };
    }
    if (risk >= 4) {
      return { risk, label: "Volatile", className: "down", direction: 0, periodPct, dayPct, low, high };
    }
    if (risk === 3 || (upSteps > 0 && downSteps > 0)) {
      return { risk, label: "Choppy", className: "flat", direction: 0, periodPct, dayPct, low, high };
    }
    if (flatSteps >= 2 || Math.abs(periodPct) < 2) {
      return { risk, label: "Stable", className: "flat", direction: 0, periodPct, dayPct, low, high };
    }
    return { risk, label: "Mixed", className: "flat", direction: 0, periodPct, dayPct, low, high };
  }

  function currentState(itemName) {
    return marketLedger[city]?.[itemName];
  }

  function syncCurrentMarket() {
    items.forEach((item) => {
      const state = currentState(item.name);
      if (!state) return;
      const analytics = analyticsFromHistory(state.history);
      item.price = state.price;
      item.last = state.last;
      item.history = state.history;
      item.trend = analytics.direction;
      item.risk = analytics.risk;
    });
  }

  function advanceAllMarkets() {
    cities.forEach((cityName) => {
      catalog.forEach((entry) => {
        const state = marketLedger[cityName][entry.name];
        const anchor = marketAnchor(cityName, entry.name);
        const baseNoise = 0.012 + entry.baseRisk * 0.0065;
        const meanReversion = ((anchor - state.price) / Math.max(1, anchor)) * 0.045;
        const momentumNoise = (Math.random() - 0.5) * (0.008 + entry.baseRisk * 0.004);

        state.momentum = clampValue(state.momentum * 0.68 + momentumNoise, -0.09, 0.09);

        let shock = 0;
        const shockChance = 0.012 + entry.baseRisk * 0.007;
        if (Math.random() < shockChance) {
          shock = (Math.random() < 0.5 ? -1 : 1) * (0.035 + Math.random() * entry.baseRisk * 0.021);
        }

        const noise = (Math.random() - 0.5) * baseNoise;
        const move = clampValue(state.momentum + meanReversion + noise + shock, -0.24, 0.24);

        state.last = state.price;
        state.price = Math.max(25, Math.round(state.price * (1 + move)));
        state.history.push(state.price);
        if (state.history.length > 10) state.history.shift();
      });
    });
    applyMarketManMarketEffects();
    syncCurrentMarket();
  }

  function signedPercent(value) {
    if (Math.abs(value) < 0.05) return "0.0%";
    return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
  }

  function riskTicks(risk) {
    return `<span class="riskTicks" aria-hidden="true">${Array.from(
      { length: 5 },
      (_, index) => `<i class="${index < risk ? "on" : ""}"></i>`,
    ).join("")}</span>`;
  }

  trendLabel = function rebuiltTrendLabel(item) {
    const analytics = analyticsFromHistory(item.history);
    return `<span class="${analytics.className}">${analytics.label}</span>`;
  };

  spark = function rebuiltSpark(item) {
    const values = item.history.map(Number);
    const analytics = analyticsFromHistory(values);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = Math.max(1, max - min);
    const width = 320;
    const height = 76;
    const padX = 8;
    const padY = 8;
    const plotWidth = width - padX * 2;
    const plotHeight = height - padY * 2;
    const points = values.map((value, index) => {
      const x = padX + index * (plotWidth / Math.max(1, values.length - 1));
      const y = padY + plotHeight - ((value - min) / range) * plotHeight;
      return { x, y, value };
    });
    const color =
      analytics.className === "up"
        ? "#78e39a"
        : analytics.className === "down"
          ? "#ff7474"
          : "#d4af37";
    const recent = values.slice(-4).map((value) => money(value)).join(" → ");
    const dayClass = analytics.dayPct > 0.05 ? "up" : analytics.dayPct < -0.05 ? "down" : "flat";

    return `
      <div class="chartBlock">
        <div class="chartMeta"><span>10-day tape</span><span>Low ${money(min)} · High ${money(max)}</span></div>
        <svg class="spark" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="${item.name} recent price chart">
          <title>${item.name}: ${values.map((value) => money(value)).join(", ")}</title>
          <line x1="${padX}" y1="18" x2="${width - padX}" y2="18" stroke="rgba(212,175,55,.11)" />
          <line x1="${padX}" y1="38" x2="${width - padX}" y2="38" stroke="rgba(212,175,55,.11)" />
          <line x1="${padX}" y1="58" x2="${width - padX}" y2="58" stroke="rgba(212,175,55,.11)" />
          <polyline points="${points.map((point) => `${point.x},${point.y}`).join(" ")}" fill="none" stroke="${color}" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round" />
          ${points
            .map(
              (point, index) =>
                `<circle cx="${point.x}" cy="${point.y}" r="${index === points.length - 1 ? 3.8 : 2.2}" fill="${color}"><title>${money(point.value)}</title></circle>`,
            )
            .join("")}
        </svg>
        <div class="chartFooter"><span>Oldest → newest</span><span class="dayChange ${dayClass}">Today ${signedPercent(analytics.dayPct)}</span></div>
        <div class="recentPrices"><b>Last four:</b> ${recent}</div>
      </div>`;
  };

  renderMarket = function rebuiltRenderMarket() {
    syncCurrentMarket();
    const marketHead = document.querySelector(".marketHead");
    const marketElement = document.getElementById("market");

    if (marketHead) {
      marketHead.innerHTML = `
        <div class="marketHeadTitle">
          <strong>Market Exchange</strong>
          <small>Live prices · local trades</small>
        </div>
        <div class="marketHeadActions">
          <span class="cityChip">${city}</span>
          <button class="hubButton" onclick="showPriceHub()">CITY PRICE BOARD</button>
        </div>`;
    }

    if (!marketElement) return;
    marketElement.innerHTML = items
      .map((item, index) => {
        const analytics = analyticsFromHistory(item.history);
        const changeClass =
          analytics.dayPct > 0.05 ? "up" : analytics.dayPct < -0.05 ? "down" : "flat";
        return `
          <article class="itemCard">
            <div class="itemTop">
              <div>
                <div class="itemName">${item.name}</div>
                <div class="metaRow">
                  <span class="riskBadge risk-${analytics.risk}" title="Risk is calculated from recent price swings">Risk ${analytics.risk}/5 ${riskTicks(analytics.risk)}</span>
                  <span class="trendBadge ${analytics.className}">${analytics.label}</span>
                  <span class="marketSignal">${betaSignal(item)}</span>
                </div>
              </div>
              <div>
                <div class="price">${money(item.price)}</div>
                <div class="dayChange ${changeClass}">${signedPercent(analytics.dayPct)} today</div>
              </div>
            </div>
            ${spark(item)}
            <div class="betaForecast">${forecast(item)} · Owned ${inventory[item.name]||0}</div>
            <div class="buttons">
              <button class="btnGold" onclick="buyItem(${index})" aria-label="Buy one ${item.name}">BUY</button>
              <button class="betaSell" onclick="sellItem(${index})" aria-label="Sell one ${item.name}">SELL</button>
            </div>
          </article>`;
      })
      .join("");

    const wrapper = document.getElementById("marketWrap");
    if (wrapper) {
      wrapper.classList.add("marketPulse");
      setTimeout(() => wrapper.classList.remove("marketPulse"), 320);
    }
  };

  function conditionLabel() {
    if (health >= 80) return "Ready";
    if (health >= 55) return "Bruised";
    if (health >= 30) return "Hurt";
    return "Critical";
  }

  function effectiveCarryLimit() {
    if (health < 25) return Math.max(10, carryLimit - 10);
    if (health < 50) return Math.max(10, carryLimit - 5);
    return carryLimit;
  }

  renderHud = function rebuiltRenderHud() {
    const hudElement = document.getElementById("hud");
    if (!hudElement) return;
    const capacityPenalty = carryLimit - effectiveCarryLimit();
    hudElement.innerHTML = `
      <div class="hudCard"><div class="label">City</div><div class="value">${city}</div><div class="subValue">Local trading only</div></div>
      <div class="hudCard"><div class="label">Cash</div><div class="value">${money(cash)}</div><div class="subValue">Spendable now</div></div>
      <div class="hudCard"><div class="label">Bank</div><div class="value">${money(bank)}</div><div class="subValue">Protected funds</div></div>
      <div class="hudCard"><div class="label">Condition</div><div class="value">${health}% · ${conditionLabel()}</div><div class="meter conditionMeter"><span style="width:${clampValue(health, 0, 100)}%"></span></div><div class="subValue">${capacityPenalty ? `Carry limit −${capacityPenalty}` : "Full carrying strength"}</div></div>
      <div class="hudCard"><div class="label">Heat</div><div class="value">${heatText()}</div><div class="meter heatMeter"><span style="width:${clampValue((heat / 130) * 100, 0, 100)}%"></span></div><div class="subValue">${Math.round(heat)}/130 pressure</div></div>
      <div class="hudCard"><div class="label">Time / Blocks</div><div class="value">Y${yearNow()} D${dayOfYear()}</div><div class="subValue">${blocksOwned}/5 blocks · ${effectiveCarryLimit()} capacity</div></div>`;
  };

  const legacyRenderInv = renderInv;
  renderInv = function rebuiltRenderInventory() {
    legacyRenderInv();
    const capacity = document.getElementById("cap");
    if (capacity) {
      capacity.textContent = `${carrying}/${effectiveCarryLimit()}`;
      if (effectiveCarryLimit() < carryLimit) {
        capacity.title = "Low condition temporarily reduces carrying capacity";
      }
    }
  };

  generateIntel = function rebuiltIntel() {
    let best = null;
    catalog.forEach((entry) => {
      const prices = cities.map((cityName) => ({
        city: cityName,
        price: marketLedger[cityName][entry.name].price,
      }));
      const low = prices.reduce((choice, value) => (value.price < choice.price ? value : choice));
      const high = prices.reduce((choice, value) => (value.price > choice.price ? value : choice));
      const spread = ((high.price - low.price) / Math.max(1, low.price)) * 100;
      if (!best || spread > best.spread) best = { entry, low, high, spread };
    });

    if (!best) return;
    if(Math.random()<.32) { const goods=items[rand(0,items.length-1)]; setIntel(`Street Wire: Word is ${goods.name} may ${Math.random()<.5?"spike":"drop"} tomorrow. Unconfirmed.`); return; }
    setIntel(
      `${best.entry.name}: ${best.low.city} is cheapest at ${money(best.low.price)}; ${best.high.city} pays ${money(best.high.price)} (${best.spread.toFixed(0)}% route spread).`,
    );
  };

  refreshPrices = function rebuiltRefreshPrices() {
    advanceAllMarkets();
    if (beta.reverseUntil>=day) betaMarketMove(true);
    if (beta.chaosUntil>=day) betaMarketMove(false);
    generateIntel();
  };

  buyItem = function rebuiltBuyItem(index) {
    if (gameEnded) return;
    clickSound();
    const item = items[index];
    carrying = goodsCount(inventory);
    if (carrying >= effectiveCarryLimit()) {
      log(
        health < 50
          ? "Your condition is cutting into carrying capacity. Recover or sell something."
          : "Too much on you.",
        "bad",
      );
      return;
    }
    if (cash >= item.price) {
      cash -= item.price;
      inventory[item.name] = (inventory[item.name] || 0) + 1;
      log(`Bought ${item.name} at ${money(item.price)} in ${city}.`, "good");
      if (item.name === "Million Dollar Mixtape" && Math.random() < 0.08) mixtapeLegend();
    } else {
      log("Not enough cash.", "bad");
    }
    renderAll();
  };

  sellItem = function rebuiltSellItem(index) {
    if (gameEnded) return;
    clickSound();
    const item = items[index];
    if ((inventory[item.name] || 0) > 0) {
      inventory[item.name] -= 1;
      if (inventory[item.name] === 0) delete inventory[item.name];
      cash += item.price;
      cashSound();
      log(`Sold ${item.name} at ${money(item.price)} in ${city}.`, "good");
    } else {
      log(`No ${item.name}.`, "bad");
    }
    renderAll();
  };

  agePressure = function rebuiltAgePressure() {
    // Condition now represents actual injury. Time passing by itself does not cause random damage.
  };

  function isComedianDay() {
    return day > 0 && day % 5 === 0;
  }

  function runDayEvents(chance) {
    // The Comedian owns every fifth in-game day. Other scheduled characters wait.
    if (isComedianDay()) {
      maybeEvent(chance);
      return;
    }

    const previousDonnieWeek = lastDonnieWeek;
    maybeDonnieWeekly();
    if (lastDonnieWeek === previousDonnieWeek) maybeEvent(chance);
  }

  stay = function rebuiltStay() {
    if (gameEnded) return;
    clickSound();
    day += 1;
    heat = Math.max(0, heat - rand(0, 3));
    refreshPrices();
    log(`Stayed in ${city}. Markets moved one day.`, "info");
    runDayEvents(0.13);
    brokeCheck("stay");
    renderAll();
  };

  function strongestCityEdge(cityName) {
    let choice = null;
    catalog.forEach((entry) => {
      const local = marketLedger[cityName][entry.name].price;
      const network = average(cities.map((name) => marketLedger[name][entry.name].price));
      const delta = ((local - network) / Math.max(1, network)) * 100;
      if (!choice || Math.abs(delta) > Math.abs(choice.delta)) choice = { entry, delta };
    });
    if (!choice) return "No clear edge";
    return `${choice.entry.name} ${Math.abs(choice.delta).toFixed(0)}% ${choice.delta < 0 ? "below" : "above"} network`;
  }

  showTravel = function rebuiltTravelMenu() {
    if (gameEnded) return;
    clickSound();
    const choices = cities
      .map(
        (cityName) => `
          <button class="travelChoice ${cityName === city ? "current" : ""}" ${cityName === city ? "disabled" : `onclick="travel('${cityName}')"`}>
            <strong>${cityName}${cityName === city ? " · CURRENT" : ""}</strong>
            <small>${strongestCityEdge(cityName)}</small>
          </button>`,
      )
      .join("");
    showPanel(
      "STORAGE NETWORK",
      "",
      `<div class="conditionExplainer">Choose a storage location. A cab costs $5 unless your pass is active. Travel advances one day; compare city prices first.</div><div class="travelGrid">${choices}</div>`,
      `<button onclick="showPriceHub()">Open City Price Board</button><button onclick="closePanel()">Cancel</button>`,
      "Choose Your Route",
    );
  };

  travel = function rebuiltTravel(next) {
    if (gameEnded || !cities.includes(next) || next === city) {
      closePanel();
      return;
    }
    const fare = beta.freeUntil >= day ? 0 : 5;
    if(cash < fare){log("Not enough cash for cab fare.","bad"); return;}
    cash -= fare;
    clickSound();
    travelSound();
    const oldCity = city;
    showPanel("LEAVING " + oldCity, cityBg[oldCity], "One day passes while every city market keeps moving.", "", "Travel");

    setTimeout(() => {
      city = next;
      day += 1;
      heat += rand(2, 7);
      refreshPrices();
      log(`Traveled from ${oldCity} to ${city}.`, "info");
      renderAll();
      if (gameEnded) return;
      showPanel(
        "ARRIVED IN " + city,
        cityBg[city],
        `Storage district reached. ${strongestCityEdge(city)}.`,
        `<button onclick="finishTravelArrival()">Step In</button><button onclick="showStorageNetwork()">Storage</button>`,
        "Arrival",
      );
    }, 650);
  };

  function finishTravelArrival() {
    closePanel();
    runDayEvents(0.2);
    brokeCheck("travel");
    renderAll();
  }

  function priceBoardHtml() {
    let bestRoute = null;
    const rows = catalog
      .map((entry) => {
        const values = cities.map((cityName) => ({
          city: cityName,
          price: marketLedger[cityName][entry.name].price,
        }));
        const min = Math.min(...values.map((value) => value.price));
        const max = Math.max(...values.map((value) => value.price));
        const buyCity = values.find((value) => value.price === min)?.city;
        const sellCity = values.find((value) => value.price === max)?.city;
        const profit = max - min;
        const spread = (profit / Math.max(1, min)) * 100;
        if (!bestRoute || spread > bestRoute.spread) {
          bestRoute = { entry, buyCity, sellCity, min, max, profit, spread };
        }

        return `<tr>
          <td>${entry.name}</td>
          ${values
            .map((value) => {
              const className = value.price === min ? "bestBuy" : value.price === max ? "bestSell" : "";
              return `<td class="${className}" title="${value.city}: ${money(value.price)}">${money(value.price)}</td>`;
            })
            .join("")}
        </tr>`;
      })
      .join("");

    const route = bestRoute
      ? `<div class="routeCallout"><b>Widest current spread:</b> Buy ${bestRoute.entry.name} in ${bestRoute.buyCity} for ${money(bestRoute.min)}, then sell in ${bestRoute.sellCity} for ${money(bestRoute.max)} — ${money(bestRoute.profit)} gross per unit (${bestRoute.spread.toFixed(0)}%).</div>`
      : "";

    return `${route}
      <div class="hubLegend"><span class="buyKey">Lowest city price</span><span class="sellKey">Highest city price</span></div>
      <div class="priceBoardWrap">
        <table class="priceBoard">
          <thead><tr><th>Goods</th>${cities.map((cityName) => `<th>${cityShort[cityName]}</th>`).join("")}</tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <div class="conditionExplainer">The board is live and updates whenever a day passes. It is view-only: buying and selling still happen in your current city, ${city}.</div>`;
  }

  function showPriceHub() {
    if (gameEnded) return;
    clickSound();
    showPanel(
      "CITY PRICE BOARD",
      "",
      priceBoardHtml(),
      `<button onclick="closePanel()">Back to ${city}</button><button onclick="showTravel()">Plan Travel</button>`,
      "Trading Hub · All Cities",
    );
  }

  function recoveryCosts() {
    const missing = Math.max(0, 100 - health);
    return {
      clinic: Math.max(250, missing * 18),
      hospital: Math.max(650, missing * 38),
    };
  }

  hospital = function rebuiltRecoveryMenu() {
    if (gameEnded) return;
    clickSound();
    const costs = recoveryCosts();
    const penalty = carryLimit - effectiveCarryLimit();
    showPanel(
      "RECOVERY",
      "",
      `<div class="conditionExplainer"><b>Condition is injury, not a random timer.</b> Robberies, fights, police chases, and bad encounters can hurt you. Time passing alone no longer drains condition. ${penalty ? `Your injuries currently reduce carrying capacity by ${penalty}.` : "You have no carrying penalty."}</div>
       <div class="recoveryGrid">
         <button class="recoveryChoice" onclick="recoverLayLow()"><strong>Lay Low · Free</strong><small>One safe day. +8 condition and −12 heat. Markets still move.</small></button>
         <button class="recoveryChoice" onclick="recoverClinic()" ${health >= 100 ? "disabled" : ""}><strong>Street Clinic · ${money(costs.clinic)}</strong><small>One safe day. Restore up to 35 condition and reduce heat by 5.</small></button>
         <button class="recoveryChoice" onclick="recoverHospital()" ${health >= 100 ? "disabled" : ""}><strong>Hospital · ${money(costs.hospital)}</strong><small>One safe day. Full recovery and reduce heat by 8.</small></button>
       </div>`,
      `<button onclick="closePanel()">Cancel</button>`,
      `${health}% Condition · ${conditionLabel()}`,
    );
  };

  function finishRecovery(message) {
    closePanel();
    day += 1;
    refreshPrices();
    log(message, "good");
    renderAll();
    runDayEvents(0.1);
  }

  function recoverLayLow() {
    health = Math.min(100, health + 8);
    heat = Math.max(0, heat - 12);
    finishRecovery("Laid low for a day. Condition improved and heat cooled.");
  }

  function recoverClinic() {
    const cost = recoveryCosts().clinic;
    if (health >= 100) return;
    if (cash < cost) {
      log(`Street clinic costs ${money(cost)}. Not enough cash.`, "bad");
      hospital();
      return;
    }
    cash -= cost;
    health = Math.min(100, health + 35);
    heat = Math.max(0, heat - 5);
    hospitalSound();
    finishRecovery(`Street clinic restored condition for ${money(cost)}.`);
  }

  function recoverHospital() {
    const cost = recoveryCosts().hospital;
    if (health >= 100) return;
    if (cash < cost) {
      log(`Hospital costs ${money(cost)}. Not enough cash.`, "bad");
      hospital();
      return;
    }
    cash -= cost;
    health = 100;
    heat = Math.max(0, heat - 8);
    hospitalSound();
    finishRecovery(`Hospital fully restored condition for ${money(cost)}.`);
  }


  function setStatePrice(state, nextPrice, momentum = 0) {
    if (!state) return;
    state.last = state.price;
    state.price = Math.max(25, Math.round(nextPrice));
    if (!Array.isArray(state.history)) state.history = [state.last || state.price];
    state.history.push(state.price);
    if (state.history.length > 10) state.history.shift();
    state.momentum = clampValue(momentum, -0.12, 0.12);
  }

  function marketManPanel(title, text, buttons, tag = "Rare Street Contact") {
    showPanel(title, MARKET_MAN_ASSET, text, buttons, tag);
    const overlay = document.querySelector(".overlay");
    if (overlay) overlay.classList.add("marketManOverlay");
  }

  function randomMarketManItem() {
    const pool = catalog.filter((entry) => entry.name !== "Million Dollar Mixtape");
    return pool[rand(0, pool.length - 1)];
  }

  function bestMarketRoute() {
    let best = null;
    catalog
      .filter((entry) => entry.name !== "Million Dollar Mixtape")
      .forEach((entry) => {
        const values = cities.map((cityName) => ({
          city: cityName,
          price: marketLedger[cityName][entry.name].price,
        }));
        const low = values.reduce((choice, value) => (value.price < choice.price ? value : choice));
        const high = values.reduce((choice, value) => (value.price > choice.price ? value : choice));
        const profit = high.price - low.price;
        const spread = (profit / Math.max(1, low.price)) * 100;
        if (!best || spread > best.spread) {
          best = { entry, low, high, profit, spread };
        }
      });
    return best;
  }

  function applyMarketManMarketEffects() {
    if (marketManPendingTip && day >= marketManPendingTip.triggerDay) {
      const tip = marketManPendingTip;
      const state = marketLedger[tip.city]?.[tip.itemName];
      if (state) {
        const modifier =
          tip.outcome === "hit"
            ? 1 + tip.percent / 100
            : tip.outcome === "flat"
              ? 1 + tip.percent / 100
              : 1 - tip.percent / 100;
        setStatePrice(
          state,
          state.price * modifier,
          tip.outcome === "hit" ? 0.07 : tip.outcome === "miss" ? -0.07 : 0,
        );
        if (tip.outcome === "hit") {
          winSound();
          log(`Market Man called it: ${tip.itemName} jumped ${tip.percent}% in ${tip.city}.`, "good");
          setIntel(`Market Man hit: ${tip.itemName} is surging in ${tip.city}.`);
        } else if (tip.outcome === "flat") {
          log(`Market Man's ${tip.itemName} tip in ${tip.city} barely moved.`, "warn");
          setIntel(`Market Man update: ${tip.itemName} stayed nearly flat in ${tip.city}.`);
        } else {
          lossSound();
          log(`Chaos: ${tip.itemName} fell ${tip.percent}% in ${tip.city}.`, "bad");
          setIntel(`Market Man chaos: ${tip.itemName} reversed hard in ${tip.city}.`);
        }
      }
      marketManPendingTip = null;
    }

    if (marketManRouteLock && marketManRouteLock.movesRemaining > 0) {
      const lock = marketManRouteLock;
      const buyState = marketLedger[lock.buyCity]?.[lock.itemName];
      const sellState = marketLedger[lock.sellCity]?.[lock.itemName];
      if (buyState && buyState.price > lock.buyCeiling) {
        buyState.price = Math.round(lock.buyCeiling);
        buyState.history[buyState.history.length - 1] = buyState.price;
        buyState.momentum = Math.min(buyState.momentum, 0);
      }
      if (sellState && sellState.price < lock.sellFloor) {
        sellState.price = Math.round(lock.sellFloor);
        sellState.history[sellState.history.length - 1] = sellState.price;
        sellState.momentum = Math.max(sellState.momentum, 0);
      }
      lock.movesRemaining -= 1;
      if (lock.movesRemaining <= 0) {
        log(`Market Man's protected ${lock.itemName} route expired.`, "info");
        marketManRouteLock = null;
      }
    }
  }

  function scheduleNextMarketMan() {
    lastMarketManDay = day;
    nextMarketManDay = day + rand(6, 10);
  }

  function maybeMarketManEvent() {
    if (day < nextMarketManDay || day - lastMarketManDay < 5) return false;
    if (day - lastEventDay < 2) return false;
    scheduleNextMarketMan();
    lastEvent = Date.now();
    lastEventDay = day;
    showMarketMan();
    return true;
  }

  function showMarketMan() {
    clickSound();
    if (Math.random() < 0.1) {
      marketManChaosOffer();
      return;
    }
    marketManPanel(
      "MARKET MAN",
      `<div class="marketManQuote">“I don't sell certainty. I sell timing.”</div>
       <div class="marketManIntro">Pick your play. The safer the move, the smaller the upside. The exciting one might make you rich—or make the market laugh at you.</div>`,
      `<div class="marketManChoices">
         <button onclick="marketManOfferTip()"><strong>HOT TIP</strong><small>A next-day price call. Usually right. Sometimes chaos.</small></button>
         <button onclick="marketManOfferDeal()"><strong>BACKROOM DEAL</strong><small>Discounted goods with a small chance the market collapses.</small></button>
         <button onclick="marketManSafePlay()"><strong>SAFE PLAY</strong><small>Reliable route intel with two protected market moves.</small></button>
       </div>
       <button onclick="closePanel();renderAll()">Walk Away</button>`,
      "Helpful Wild Card",
    );
  }

  function marketManOfferTip() {
    const entry = randomMarketManItem();
    const targetCity = cities[rand(0, cities.length - 1)];
    marketManPendingTip = {
      itemName: entry.name,
      city: targetCity,
      triggerDay: day + 1,
      outcome: null,
      percent: 0,
    };
    marketManPanel(
      "HOT TIP",
      `<div class="marketManQuote">“${entry.name}. ${targetCity}. Next move.”</div>
       <div class="marketManIntro">The call triggers when the next day advances. You can buy now, travel, stay, or ignore it—but once the market moves, the result is locked in.</div>`,
      `<button class="btnGold" onclick="marketManAcceptTip()">Trust the Tip</button>
       <button onclick="marketManCancelTip()">Choose Another Play</button>`,
      "Market Man Intel",
    );
  }

  function marketManAcceptTip() {
    if (!marketManPendingTip) return showMarketMan();
    const roll = Math.random();
    if (roll < 0.7) {
      marketManPendingTip.outcome = "hit";
      marketManPendingTip.percent = rand(20, 45);
    } else if (roll < 0.9) {
      marketManPendingTip.outcome = "flat";
      marketManPendingTip.percent = rand(-2, 4);
    } else {
      marketManPendingTip.outcome = "miss";
      marketManPendingTip.percent = rand(15, 30);
    }
    const tip = marketManPendingTip;
    setIntel(`Market Man says ${tip.itemName} in ${tip.city} moves on the next day.`);
    log(`Accepted Market Man's ${tip.itemName} tip for ${tip.city}.`, "warn");
    closePanel();
    renderAll();
  }

  function marketManCancelTip() {
    marketManPendingTip = null;
    showMarketMan();
  }

  function marketManOfferDeal() {
    const entry = randomMarketManItem();
    const state = marketLedger[city][entry.name];
    const discount = rand(15, 25);
    const quantity = rand(3, 5);
    const unitPrice = Math.max(25, Math.round(state.price * (1 - discount / 100)));
    marketManDealOffer = {
      itemName: entry.name,
      unitPrice,
      quantity,
      city,
      discount,
    };
    marketManPanel(
      "BACKROOM DEAL",
      `<div class="marketManQuote">“${quantity} units of ${entry.name}. ${money(unitPrice)} each.”</div>
       <div class="marketManDealStats"><span>Current market: <b>${money(state.price)}</b></span><span>Your discount: <b>${discount}%</b></span></div>
       <div class="marketManIntro">The merchandise is real. The market afterward? That's the part nobody controls.</div>`,
      `<button class="btnGold" onclick="marketManBuyDeal()">Buy What I Can</button>
       <button onclick="marketManCancelDeal()">Choose Another Play</button>`,
      "Limited Offer",
    );
  }

  function marketManBuyDeal() {
    const offer = marketManDealOffer;
    if (!offer) return showMarketMan();
    const capacity = Math.max(0, effectiveCarryLimit() - goodsCount(inventory));
    const affordable = Math.floor(cash / offer.unitPrice);
    const quantity = Math.min(offer.quantity, capacity, affordable);
    if (quantity <= 0) {
      marketManPanel(
        "NO ROOM FOR THE DEAL",
        `You need more cash or carrying space before Market Man can move the merchandise.`,
        `<button onclick="marketManOfferDeal()">See the Offer Again</button><button onclick="marketManCancelDeal()">Back</button>`,
        "Deal Blocked",
      );
      return;
    }

    cash -= quantity * offer.unitPrice;
    inventory[offer.itemName] = (inventory[offer.itemName] || 0) + quantity;
    const roll = Math.random();
    let resultText = `You bought ${quantity}x ${offer.itemName} for ${money(quantity * offer.unitPrice)}.`;
    let resultTag = "Clean Deal";

    if (roll < 0.7) {
      winSound();
      resultText += `<br><br>The deal stays quiet. No strings attached.`;
      log(`Market Man deal: ${quantity}x ${offer.itemName} at ${offer.discount}% below market.`, "good");
    } else if (roll < 0.9) {
      heat += rand(2, 6);
      resultTag = "Word Got Around";
      resultText += `<br><br>The goods are clean, but somebody talked. Heat rose a little.`;
      log(`Market Man deal landed, but added a little heat.`, "warn");
    } else {
      const state = marketLedger[offer.city]?.[offer.itemName];
      const crash = rand(15, 30);
      if (state) setStatePrice(state, state.price * (1 - crash / 100), -0.08);
      lossSound();
      resultTag = "Chaos Hit";
      resultText += `<br><br>The local ${offer.itemName} market immediately crashed ${crash}%.`;
      log(`Market Man chaos: ${offer.itemName} crashed after the deal.`, "bad");
    }

    marketManDealOffer = null;
    syncCurrentMarket();
    marketManPanel(
      "DEAL COMPLETE",
      resultText,
      `<button class="btnGold" onclick="closePanel();renderAll()">Back to the Market</button>`,
      resultTag,
    );
    renderAll();
  }

  function marketManCancelDeal() {
    marketManDealOffer = null;
    showMarketMan();
  }

  function marketManSafePlay() {
    const route = bestMarketRoute();
    if (!route) {
      closePanel();
      return;
    }
    marketManRouteLock = {
      itemName: route.entry.name,
      buyCity: route.low.city,
      sellCity: route.high.city,
      buyCeiling: route.low.price,
      sellFloor: route.high.price,
      movesRemaining: 2,
    };
    setIntel(
      `Protected route: buy ${route.entry.name} in ${route.low.city} at ${money(route.low.price)} or less; sell in ${route.high.city} at ${money(route.high.price)} or more.`,
    );
    log(`Market Man protected the ${route.entry.name} route for two market moves.`, "good");
    marketManPanel(
      "SAFE PLAY LOCKED",
      `<div class="marketManRoute">
         <span>BUY</span><b>${route.entry.name}</b><strong>${route.low.city} · ${money(route.low.price)}</strong>
         <em>→</em>
         <span>SELL</span><b>${route.entry.name}</b><strong>${route.high.city} · ${money(route.high.price)}</strong>
       </div>
       <div class="marketManIntro">Potential gross profit: <b>${money(route.profit)} per unit</b> (${route.spread.toFixed(0)}%). Market Man guarantees the buy ceiling and sell floor for the next two day advances.</div>`,
      `<button class="btnGold" onclick="closePanel();renderAll()">Use the Route</button>`,
      "Reliable Intel",
    );
  }

  function marketManChaosOffer() {
    marketManPanel(
      "PLANS CHANGED",
      `<div class="marketManQuote">“Move now. Ask questions later.”</div>
       <div class="marketManIntro">Accept and Market Man will force an immediate market move. Most of the time it creates an opportunity. Sometimes the opportunity is for somebody else.</div>`,
      `<button class="btnGold" onclick="marketManResolveChaos()">Accept the Chaos</button>
       <button onclick="closePanel();renderAll()">Not Today</button>`,
      "Rare Chaos Call",
    );
  }

  function marketManResolveChaos() {
    const entry = randomMarketManItem();
    const state = marketLedger[city]?.[entry.name];
    const roll = Math.random();
    let text = "";
    let tag = "Chaos Result";
    if (roll < 0.7) {
      const spike = rand(25, 50);
      if (state) setStatePrice(state, state.price * (1 + spike / 100), 0.09);
      winSound();
      text = `${entry.name} exploded ${spike}% in ${city}. Market Man just created a selling window.`;
      log(`Market Man chaos created a ${spike}% ${entry.name} spike.`, "good");
      tag = "Opportunity Created";
    } else if (roll < 0.9) {
      catalog.forEach((item) => {
        const local = marketLedger[city][item.name];
        const shift = rand(-6, 6);
        setStatePrice(local, local.price * (1 + shift / 100), shift / 1000);
      });
      text = `Every market in ${city} shifted at once. Some doors opened. Others closed.`;
      log(`Market Man scrambled every ${city} market.`, "warn");
      tag = "Everything Moved";
    } else {
      const crash = rand(20, 35);
      if (state) setStatePrice(state, state.price * (1 - crash / 100), -0.1);
      heat += rand(6, 12);
      lossSound();
      text = `${entry.name} collapsed ${crash}% in ${city}, and the sudden move added heat.`;
      log(`Market Man chaos backfired on ${entry.name}.`, "bad");
      tag = "Chaos Won";
    }
    syncCurrentMarket();
    marketManPanel(
      "MARKET MOVED",
      text,
      `<button class="btnGold" onclick="closePanel();renderAll()">Handle It</button>`,
      tag,
    );
    renderAll();
  }

  maybeEvent = function rebuiltEventRoll(chance) {
    if (gameEnded || lastEventRollDay === day) return;
    lastEventRollDay = day;

    const now = Date.now();

    // Guaranteed schedule: The Comedian appears on days 5, 10, 15, 20, and so on.
    // This intentionally bypasses the normal event cooldown and takes priority over
    // Market Man, Donnie, and random street events for that day.
    if (isComedianDay()) {
      lastEvent = now;
      lastEventDay = day;
      showComedian();
      return;
    }

    if (maybeMarketManEvent()) return;
    // The previous random encounters retain their original odds and cooldown.
    if (day - lastEventDay >= 3 && now - lastEvent >= 12000) {
      const heatBonus = heat >= 95 ? 0.04 : heat >= 70 ? 0.02 : 0;
      const protection = Math.min(0.035, blocksOwned * 0.007);
      const finalChance = clampValue(Number(chance || 0.12) + heatBonus - protection, 0.06, 0.23);
      if (Math.random() <= finalChance) {
        lastEvent = now;
        lastEventDay = day;
        const roll = Math.random();
        if (roll < 0.21) showTonie();
        else if (roll < 0.44) policeEvent();
        else if (roll < 0.6) robberyEvent();
        else if (roll < 0.71) showRico();
        else if (roll < 0.81) showEddy();
        else if (roll < 0.92) showCake();
        else showPerrkey();
        return;
      }
    }
    // Heat adds character encounters, including hostile conflict at high heat.
    // The same saved event-day cooldown prevents duplicate encounters or refresh farming.
    const pressureChance = heat >= 95 ? 0.30 : heat >= 70 ? 0.20 : heat >= 50 ? 0.13 : heat >= 30 ? 0.07 : 0;
    if (pressureChance > 0 && day - lastEventDay >= 2 && typeof window.openStreetPressureEncounter === 'function' && Math.random() < pressureChance) {
      if (window.openStreetPressureEncounter({heat, day, city})) {
        lastEvent = now; lastEventDay = day;
      }
    }
  };

  saveGame = function rebuiltSaveGame(manual = false) {
    if (gameEnded) return;
    const screen = document.getElementById("startScreen");
    if (screen && screen.style.display !== "none" && !manual) return;

    const save = {
      rebuildVersion: 3,
      beta,
      cash,
      bank,
      day,
      city,
      health,
      heat,
      blocksOwned,
      inventory,
      storage,
      carryLimit,
      brokeTravelCount,
      lastDonnieWeek,
      donnieRespect,
      legacyWinSeen,
      empireWinSeen,
      lastHeatSaveDay,
      lastEventDay,
      lastEventRollDay,
      lastDiceWeek,
      dicePoint,
      comicUnlocked,
      comicLastUnlockDay,
      lastMarketManDay,
      nextMarketManDay,
      marketManPendingTip,
      marketManRouteLock,
      marketLedger,
    };

    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    if (manual) log("Game saved.", "good");
  };

  loadGame = function rebuiltLoadGame() {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;

    try {
      const save = JSON.parse(raw);
      beta = {...freshBeta(), ...(save.beta || {})};
      applyRetro();
      cash = Number(save.cash ?? cash);
      bank = Number(save.bank ?? bank);
      day = Number(save.day ?? day);
      city = cities.includes(save.city) ? save.city : city;
      health = clampValue(Number(save.health ?? health), 0, 100);
      heat = Math.max(0, Number(save.heat ?? heat));
      blocksOwned = Number(save.blocksOwned ?? blocksOwned);
      inventory = save.inventory || {};
      storage = save.storage || {};
      carryLimit = Number(save.carryLimit ?? carryLimit);
      brokeTravelCount = Number(save.brokeTravelCount ?? 0);
      lastDonnieWeek = Number(save.lastDonnieWeek ?? 0);
      donnieRespect = Number(save.donnieRespect ?? 0);
      legacyWinSeen = Boolean(save.legacyWinSeen);
      empireWinSeen = Boolean(save.empireWinSeen);
      lastHeatSaveDay = Number(save.lastHeatSaveDay ?? -99);
      lastEventDay = Number(save.lastEventDay ?? -99);
      lastEventRollDay = Number(save.lastEventRollDay ?? -99);
      lastDiceWeek = Number.isSafeInteger(save.lastDiceWeek) && save.lastDiceWeek >= 0 ? save.lastDiceWeek : 0;
      dicePoint = [4,5,6,8,9,10].includes(save.dicePoint) ? save.dicePoint : 0;
      comicUnlocked = Number.isSafeInteger(save.comicUnlocked) && save.comicUnlocked >= 0 ? save.comicUnlocked : 0;
      comicLastUnlockDay = Number.isSafeInteger(save.comicLastUnlockDay) ? save.comicLastUnlockDay : -99;
      lastMarketManDay = Number(save.lastMarketManDay ?? -99);
      nextMarketManDay = Number(save.nextMarketManDay ?? day + rand(6, 10));
      marketManPendingTip = save.marketManPendingTip || null;
      marketManRouteLock = save.marketManRouteLock || null;
      marketLedger = hydrateLedger(save.marketLedger);

      if (!save.marketLedger && Array.isArray(save.items)) {
        save.items.forEach((savedItem) => {
          const entry = marketLedger[city]?.[savedItem.name];
          if (!entry) return;
          entry.price = Math.max(25, Number(savedItem.price) || entry.price);
          entry.last = Math.max(25, Number(savedItem.last) || entry.last);
          if (Array.isArray(savedItem.history) && savedItem.history.length) {
            entry.history = savedItem.history.map(Number).filter(Number.isFinite).slice(-10);
          }
          entry.momentum = clampValue(Number(savedItem.trend || 0) * 0.012, -0.08, 0.08);
        });
      }

      syncCurrentMarket();
      log("Saved run loaded into the rebuilt market.", "good");
      return true;
    } catch {
      clearSavedGame();
      return false;
    }
  };

  const legacyClosePanel = closePanel;
  closePanel = function rebuiltClosePanel() {
    legacyClosePanel();
    document.body.classList.remove("modalOpen");
  };

  showPanel = function rebuiltShowPanel(title, img, text, buttons, tag = "Comic Event") {
    closePanel();
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", title);
    overlay.innerHTML = `<div class="comic"><div class="comicTag">${tag}</div>${img ? `<img src="${img}" alt="" onerror="this.classList.add('broken')">` : ""}<div class="comicTitle">${title}</div><div class="comicText">${text}</div><div>${buttons}</div></div>`;
    document.body.appendChild(overlay);
    betaCutscene(overlay,title,tag);
    document.body.classList.add("modalOpen");
    document.body.style.animation = "shake .2s";
    setTimeout(() => {
      document.body.style.animation = "";
      overlay.querySelector("button, [tabindex='0']")?.focus();
    }, 220);
  };

  function addGameBar() {
    const gameElement = document.getElementById("game");
    const hudElement = document.getElementById("hud");
    if (!gameElement || !hudElement || document.querySelector(".gameBar")) return;
    const bar = document.createElement("div");
    bar.className = "gameBar";
    bar.innerHTML = `<div class="gameBarBrand"><span class="gameBarTitle">THE PU$HER</span><span class="gameBarSub">Market Run · Rebuilt</span></div><button onclick="showPriceHub()">Compare Cities</button>`;
    gameElement.insertBefore(bar, hudElement);
  }

  function updateActionDeck() {
    const deck = document.querySelector(".bottom");
    if (!deck) return;
    const actions = Array.from(deck.querySelectorAll(".action"));
    actions.forEach((action) => {
      const handler = action.getAttribute("onclick") || "";
      if (handler.includes("hospital")) action.textContent = "RECOVER";
      if (handler.includes("stay") || handler.includes("travel")) action.classList.add("primaryAction");
      action.setAttribute("role", "button");
      action.setAttribute("tabindex", "0");
    });

    if (!deck.querySelector("[data-price-hub]")) {
      const hub = document.createElement("div");
      hub.className = "action primaryAction";
      hub.dataset.priceHub = "true";
      hub.setAttribute("role", "button");
      hub.setAttribute("tabindex", "0");
      hub.setAttribute("onclick", "showPriceHub()");
      hub.textContent = "PRICE HUB";
      const saveAction = actions.find((action) => (action.getAttribute("onclick") || "").includes("manualSave"));
      deck.insertBefore(hub, saveAction || null);
    }
  }

  function updateHandbook() {
    const version = document.getElementById("ver");
    const cloud = document.getElementById("cloud");
    if (version) version.textContent = "v2.4 STREET CONFLICT · 7–11";
    if (cloud) cloud.textContent = "● DEVICE SAVE READY";

    document.querySelectorAll(".graffitiRule").forEach((rule) => {
      const text = rule.textContent || "";
      if (text.includes("THE MARKET")) {
        rule.innerHTML = `<b>THE MARKET</b><br>Every graph, trend label, price change, and Risk 1–5 score comes from the same live price history. Rising means the recent line is consistently climbing. Mixed swings show Choppy or Volatile instead of pretending to be Stable.`;
      } else if (text.includes("STAY / TRAVEL")) {
        rule.innerHTML = `<b>STAY / TRAVEL</b><br>STAY and TRAVEL each move every city market forward one day. Open PRICE HUB to compare all cities before you move. The board is view-only; trades happen where you are.`;
      } else if (text.includes("HEALTH / HOSPITAL")) {
        rule.innerHTML = `<b>CONDITION / RECOVERY</b><br>Condition drops only when something actually hurts you—fights, robberies, chases, and bad encounters. Low condition reduces carrying capacity. Lay low for free, use a clinic, or pay for a full hospital recovery.`;
      } else if (text.includes("THE STREETS")) {
        rule.innerHTML = `<b>THE STREETS</b><br>Street events roll only when a day passes, never on every buy or sell. Normal events have at least a three-day gap, while <b>THE COMEDIAN</b> is guaranteed on every fifth in-game day: Day 5, 10, 15, 20, and so on. His card-game interrupt stays on that schedule; optional spar invitations can feature any character. High heat still raises danger. From 30 heat upward, pressure can also invite any of the eight characters to an optional spar, at least two game days apart. Discover comic pages by meeting characters; a new page unlocks at most once per in-game day. Comic cutscenes appear during encounters.<br><br><b>MARKET MAN</b> remains a rare helpful wild card who returns about every 6–10 day advances. His Hot Tip is usually right, his Backroom Deal is discounted, and his Safe Play protects a route for two moves—but chaos is always possible.`;
      }
    });
  }

  function installComedianTestMode() {
    try {
      if (new URLSearchParams(window.location.search).get("comedian") !== "1") return;
      const originalStartRun = window.startRun;
      const originalContinueRun = window.continueRun;
      if (typeof originalStartRun === "function") {
        window.startRun = function comedianTestStart() {
          originalStartRun();
          setTimeout(() => showComedian(), 1650);
        };
      }
      if (typeof originalContinueRun === "function") {
        window.continueRun = function comedianTestContinue() {
          originalContinueRun();
          setTimeout(() => showComedian(), 1200);
        };
      }
    } catch {}
  }

  function installMarketManTestMode() {
    try {
      if (new URLSearchParams(window.location.search).get("marketman") !== "1") return;
      const originalStartRun = window.startRun;
      const originalContinueRun = window.continueRun;
      if (typeof originalStartRun === "function") {
        window.startRun = function marketManTestStart() {
          originalStartRun();
          setTimeout(() => showMarketMan(), 1650);
        };
      }
      if (typeof originalContinueRun === "function") {
        window.continueRun = function marketManTestContinue() {
          originalContinueRun();
          setTimeout(() => showMarketMan(), 1200);
        };
      }
    } catch {}
  }


  // Save portability is deliberately separate from gameplay and the original save key.
  function installSaveTransfer() {
    const prefix = "PUSHER-SAVE-1\n";
    const backupKey = SAVE_KEY + "_transfer_backup";
    const start = document.getElementById("startScreen");
    const names = new Set(catalog.map(entry => entry.name));
    const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
    const finite = value => typeof value === "number" && Number.isFinite(value);
    const count = value => Number.isSafeInteger(value) && value >= 0;
    const numberFields = ["cash","bank","day","health","heat","blocksOwned","carryLimit"];
    const extraNumbers = ["brokeTravelCount","lastDonnieWeek","donnieRespect","lastHeatSaveDay","lastEventDay","lastEventRollDay","lastMarketManDay","nextMarketManDay","comicUnlocked","comicLastUnlockDay","lastDiceWeek","dicePoint"];
    const goods = value => record(value) && Object.entries(value).every(([name, quantity]) => names.has(name) && count(quantity));
    function validSave(save) {
      if (!record(save) || !numberFields.every(k => finite(save[k])) ||
          !Number.isSafeInteger(save.day) || save.day < 1 ||
          save.health <= 0 || save.health > 100 || save.heat < 0 ||
          !count(save.blocksOwned) || !count(save.carryLimit) ||
          !cities.includes(save.city) || !goods(save.inventory) || !record(save.storage) ||
          !Object.entries(save.storage).every(([place, value]) => cities.includes(place) && goods(value)) ||
          !extraNumbers.every(k => save[k] === undefined || finite(save[k]))) return false;
      if (save.rebuildVersion !== undefined && save.rebuildVersion !== 3) return false;
      if (save.dicePoint !== undefined && ![0,4,5,6,8,9,10].includes(save.dicePoint)) return false;
      if (save.lastDiceWeek !== undefined && !count(save.lastDiceWeek)) return false;
      if (save.comicUnlocked !== undefined && !count(save.comicUnlocked)) return false;
      if (save.comicLastUnlockDay !== undefined && !Number.isSafeInteger(save.comicLastUnlockDay)) return false;
      if (save.marketLedger !== undefined) {
        if (!record(save.marketLedger) || !cities.every(place =>
          record(save.marketLedger[place]) && catalog.every(({name}) => {
            const e = save.marketLedger[place][name];
            return record(e) && finite(e.price) && e.price >= 25 && finite(e.last) &&
              finite(e.momentum) && Array.isArray(e.history) && e.history.length >= 4 &&
              e.history.length <= 10 && e.history.every(n => finite(n) && n >= 25);
          }))) return false;
      } else if (!Array.isArray(save.items) || !save.items.every(e => record(e) &&
        names.has(e.name) && finite(e.price) && finite(e.last) &&
        (e.trend === undefined || finite(e.trend)) &&
        Array.isArray(e.history) && e.history.every(finite))) return false;
      const tip = save.marketManPendingTip;
      if (tip != null && (!record(tip) || !names.has(tip.itemName) || !cities.includes(tip.city) ||
        !finite(tip.triggerDay) || !finite(tip.percent) || ![null,"hit","flat","miss"].includes(tip.outcome))) return false;
      const lock = save.marketManRouteLock;
      if (lock != null && (!record(lock) || !names.has(lock.itemName) || !cities.includes(lock.buyCity) ||
        !cities.includes(lock.sellCity) || !finite(lock.buyCeiling) || !finite(lock.sellFloor) || !count(lock.movesRemaining))) return false;
      return true;
    }
    function parseSave(value) {
      let raw = String(value).trim();
      if (raw.startsWith(prefix)) raw = raw.slice(prefix.length);
      if (raw.length > 250000) throw new Error("Save is too large.");
      const save = JSON.parse(raw, (key, value) => {
        if (["__proto__","constructor","prototype"].includes(key)) throw new Error("Invalid save.");
        return value;
      });
      if (!validSave(save)) throw new Error("This is not a compatible Market Run save.");
      return {raw, save};
    }
    const summary = save => `Day ${save.day.toLocaleString()} · ${save.city} · Bank ${save.bank.toLocaleString("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0})} · Cash ${save.cash.toLocaleString("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0})}`;
    function openTransfer() {
      if (document.getElementById("saveTransferDialog")) return;
      const fromMenu = start.style.display !== "none";
      const dialog = document.createElement("div");
      dialog.id = "saveTransferDialog";
      dialog.setAttribute("role","dialog");
      dialog.setAttribute("aria-modal","true");
      dialog.setAttribute("aria-label","Save transfer");
      dialog.style.cssText = "position:fixed;inset:0;z-index:2147483646;background:rgba(0,0,0,.92);display:flex;align-items:center;justify-content:center;padding:12px;overflow:auto";
      dialog.innerHTML = `<div style="box-sizing:border-box;width:min(100%,520px);max-height:85dvh;overflow:auto;border:2px solid #d4af37;background:#090909;color:#f4e6a0;border-radius:10px;padding:16px;font:16px/1.4 system-ui;box-shadow:0 0 32px #000">
        <h2 style="font-size:22px;margin:0 0 8px;color:#f4e6a0">SAVE TRANSFER</h2>
        <p style="margin:0 0 12px;color:#ddd">Copy this save code to Notes, or download a backup. Open Save Transfer on the other device or Home Screen app to restore it.</p>
        <div id="transferStatus" role="status" style="font-size:14px;min-height:24px;margin:8px 0;color:#f4e6a0"></div>
        <textarea id="transferCode" aria-label="Save code" spellcheck="false" autocapitalize="off" autocomplete="off" style="width:100%;box-sizing:border-box;min-height:110px;padding:10px;background:#161616;color:#fff;border:1px solid #a78b35;border-radius:5px;font:16px monospace;resize:vertical" placeholder="Paste a copied save code here"></textarea>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">
          <button data-transfer="copy" type="button">Copy save</button><button data-transfer="download" type="button">Download backup</button>
          ${fromMenu ? '<button data-transfer="restore" type="button">Restore save</button><button data-transfer="file" type="button">Open backup</button>' : ''}
          <button data-transfer="close" type="button">Close</button>
        </div>
        <input id="transferFile" type="file" accept=".json,.txt,.pusher,application/json,text/plain" style="display:none">
        <p style="font-size:12px;color:#aaa;margin-bottom:0">Your code stays on your device. Importing only replaces your saved run after confirmation; the previous save is backed up.</p>
        ${fromMenu ? '<button data-transfer="previous" type="button" style="margin-top:8px;display:none">Copy previous save</button>' : ''}
      </div>`;
      document.body.appendChild(dialog);
      const area = dialog.querySelector("#transferCode");
      const status = dialog.querySelector("#transferStatus");
      const setStatus = msg => {status.textContent = msg;};
      for (const b of dialog.querySelectorAll("button")) b.style.cssText += ";min-height:44px;padding:10px 12px;border:1px solid #d4af37;border-radius:5px;background:#191919;color:#f4e6a0;font:700 14px system-ui;cursor:pointer";
      let raw = null;
      try {
        if (!fromMenu && !gameEnded) saveGame(true);
        raw = localStorage.getItem(SAVE_KEY);
        if (raw) {
          const loaded = parseSave(raw);
          area.value = prefix + loaded.raw;
          setStatus(summary(loaded.save));
        } else setStatus("No saved run here yet. Paste a code from your other device.");
        if (fromMenu && localStorage.getItem(backupKey)) dialog.querySelector('[data-transfer="previous"]').style.display = "inline-block";
      } catch { setStatus("Unable to read this saved run. Your existing save has not been changed."); }
      async function copy(value) {
        area.value = value;
        area.focus(); area.select(); area.setSelectionRange(0, area.value.length);
        try {
          if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
          await navigator.clipboard.writeText(value);
          setStatus("Copied. Paste into Notes or Save Transfer in the other browser.");
        } catch {
          setStatus("Save code selected. Tap Copy in your phone's text menu.");
        }
      }
      dialog.addEventListener("click", async event => {
        const action = event.target.closest("[data-transfer]")?.dataset.transfer;
        if (!action) return;
        try {
          if (action === "close") { dialog.remove(); return; }
          if (action === "file") { dialog.querySelector("#transferFile").click(); return; }
          if (action === "copy" || action === "download" || action === "previous") {
            const stored = localStorage.getItem(action === "previous" ? backupKey : SAVE_KEY);
            if (!stored) throw new Error("No saved run to export.");
            const parsed = parseSave(stored);
            const code = prefix + parsed.raw;
            if (action === "download") {
              const url = URL.createObjectURL(new Blob([code],{type:"text/plain"}));
              const link = document.createElement("a");
              link.href = url; link.download = "Market-Run-Day-" + parsed.save.day + ".pusher.txt";
              document.body.appendChild(link); link.click(); link.remove();
              setTimeout(() => URL.revokeObjectURL(url),10000);
              setStatus("Backup created. Keep the file somewhere safe.");
            } else await copy(code);
            return;
          }
          if (action === "restore" && fromMenu) {
            const imported = parseSave(area.value);
            const existing = localStorage.getItem(SAVE_KEY);
            if (!window.confirm("Restore " + summary(imported.save) + "? " +
              (existing ? "Your current saved run will be backed up before replacement." : "This will create a saved run on this device."))) return;
            if (existing && existing !== imported.raw) localStorage.setItem(backupKey, existing);
            localStorage.setItem(SAVE_KEY, imported.raw);
            setStatus("Restored! " + summary(imported.save) + ". Close, then tap Continue Saved Run.");
            if (existing && existing !== imported.raw) dialog.querySelector('[data-transfer="previous"]').style.display = "inline-block";
            raw = imported.raw;
          }
        } catch (err) {setStatus(err.message || "Transfer failed. Your previous save was not changed.");}
      });
      dialog.querySelector("#transferFile").addEventListener("change", async event => {
        const file = event.target.files?.[0];
        if (!file) return;
        try {
          if (file.size > 250000) throw new Error("Save file is too large.");
          const imported = parseSave(await file.text());
          area.value = prefix + imported.raw;
          setStatus(summary(imported.save) + ". Tap Restore save to confirm.");
        } catch (err) {setStatus(err.message || "Could not read this file.");}
      });
    }
    const menuButton = document.createElement("button");
    menuButton.type = "button";
    menuButton.className = "startBtn";
    menuButton.textContent = "SAVE TRANSFER";
    menuButton.style.cssText = "font-size:13px;padding:10px;min-height:44px";
    menuButton.addEventListener("click",openTransfer);
    const continueButton = document.getElementById("continueBtn");
    const shortcuts = document.createElement("div");
    shortcuts.style.cssText = "display:flex;gap:8px;align-items:stretch";
    menuButton.style.flex = "1";
    shortcuts.appendChild(menuButton);
    const installButton = document.createElement("button");
    installButton.type = "button";
    installButton.className = "startBtn";
    installButton.textContent = "INSTALL APP";
    installButton.style.cssText = "font-size:13px;padding:10px;min-height:44px;flex:1";
    let installPrompt;
    const installed = () => window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true;
    if (installed()) installButton.style.display = "none";
    window.addEventListener("beforeinstallprompt", event => {
      event.preventDefault();
      installPrompt = event;
    });
    window.addEventListener("appinstalled", () => {
      installPrompt = undefined;
      installButton.style.display = "none";
    });
    installButton.addEventListener("click", async () => {
      if (installPrompt) {
        const prompt = installPrompt;
        installPrompt = undefined;
        try { await prompt.prompt(); return; } catch {}
      }
      // Installation is the browser's decision. No save is changed or moved here.
      alert("Save your run via SAVE TRANSFER first if you plan to switch browsers.\n\n" +
        "iPhone/iPad: open this game in Safari, tap Share, then Add to Home Screen (Open as Web App).\n" +
        "Android: Chrome menu → Install app or Add to Home screen.\n" +
        "PC: Chrome or Edge → menu → Install app.\n\nOpen SAVE TRANSFER in the installed app to restore your code if needed.");
    });
    shortcuts.appendChild(installButton);
    continueButton.after(shortcuts);
    const deck = document.querySelector(".bottom");
    if (deck) {
      const transfer = document.createElement("button");
      transfer.type = "button"; transfer.className = "action";
      transfer.textContent = "SAVE TRANSFER";
      transfer.addEventListener("click",openTransfer);
      deck.appendChild(transfer);
    }
  }

  function installKeyboardSupport() {
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const target = event.target.closest(".action, .startBtn, .pickCard");
      if (!target) return;
      event.preventDefault();
      target.click();
    });
  }

  window.showPriceHub = showPriceHub;
  window.finishTravelArrival = finishTravelArrival;
  window.recoverLayLow = recoverLayLow;
  window.recoverClinic = recoverClinic;
  window.recoverHospital = recoverHospital;
  window.showMarketMan = showMarketMan;
  window.marketManOfferTip = marketManOfferTip;
  window.marketManAcceptTip = marketManAcceptTip;
  window.marketManCancelTip = marketManCancelTip;
  window.marketManOfferDeal = marketManOfferDeal;
  window.marketManBuyDeal = marketManBuyDeal;
  window.marketManCancelDeal = marketManCancelDeal;
  window.marketManSafePlay = marketManSafePlay;
  window.marketManResolveChaos = marketManResolveChaos;


  // Isolated Market Run beta additions.
  function freshBeta(){return {used:[],retro:false,hidden:false,doubleStorage:false,freeUntil:0,projection:false,chaosUntil:0,reverseUntil:0,allStorage:false,document:false,games:false,mode:false,sound:false,clueDay:-1};}
  function betaSignal(item){
    const state=currentState(item.name), hist=state.history; const mid=average(hist);
    return item.price>mid*1.045?'HIGH':item.price<mid*.955?'LOW':'MID';
  }
  function forecast(item){
    const h=item.history.slice(-4), drift=(h[h.length-1]-h[0])/Math.max(1,h.length-1);
    const p=Math.max(25,Math.round(item.price+drift*(beta.projection?3:1)));
    return (beta.projection?'3-day outlook ':'Tomorrow estimate ')+money(p);
  }
  function betaMarketMove(reverse){
    cities.forEach(place=>catalog.forEach(({name})=>{
      const s=marketLedger[place][name], prev=s.history[s.history.length-2]||s.last;
      const move=reverse?-(s.price-prev)*2:s.price*(Math.random()*.44-.22);
      s.price=Math.max(25,Math.round(s.price+move)); s.history[s.history.length-1]=s.price;
      s.momentum=reverse?-s.momentum:(Math.random()*.15-.075);
    }));syncCurrentMarket();
  }
  const codes={
    '2589':()=>bank+=10000000,
    '1989':()=>cash+=5000,
    '7777':()=>beta.mode=true,
    '0000':()=>heat=0,
    '1999':()=>{beta.retro=true;applyRetro()},
    '1313':()=>beta.hidden=true,
    '4444':()=>beta.doubleStorage=true,
    '8080':()=>{beta.sound=true;applyTape()},
    '2222':()=>beta.freeUntil=day+6,
    '5555':()=>beta.projection=true,
    '6666':()=>{beta.chaosUntil=day+2;betaMarketMove(false)},
    '9999':()=>beta.allStorage=true,
    '1234':()=>beta.document=true,
    '8888':()=>beta.games=true,
    '4321':()=>{beta.reverseUntil=day+2;betaMarketMove(true)}
  };
  function applyRetro(){document.body.classList.toggle('betaRetro',!!beta.retro)}
  const originalAudioMode=setAudioMode;
  function applyTape(){if(beta.sound){const el=document.getElementById('audioBadge');if(el)el.textContent='♪ HIDDEN STREET TAPE';}}
  setAudioMode=function(){originalAudioMode();applyTape();};
  const originalBeat=startStreetBeat;
  startStreetBeat=function(){originalBeat();if(beta.sound && beatTimer){clearInterval(beatTimer);beatTimer=setInterval(()=>{const s=beatStep++%16;if(s===0||s===10)kick();if(s===4||s===12)snare();if(s%2===0)hat();const bass=[49,0,58,0,65,0,55,0,49,0,58,0,65,0,55,0];if(bass[s])bassNote(bass[s]);},310)}};
  const codeDescriptions={'2589':'$10,000,000 bank','1989':'$5,000 cash','7777':'Secret mode','0000':'Reset heat','1999':'Retro graphics','1313':'Secret hideout','4444':'Double storage','8080':'Secret soundtrack','2222':'Free travel · 7 days','5555':'Future projections','6666':'Market chaos','9999':'All storage','1234':'Mysterious document','8888':'ATM mini-games','4321':'Reverse market trends'};
  function showATM(){
    if(gameEnded)return;
    showPanel('ATM','','<div class="betaATM"><div>Balance '+money(bank)+'</div><div>Cash '+money(cash)+'</div><input id="betaPin" inputmode="numeric" maxlength="4" pattern="[0-9]*" autocomplete="off" placeholder="Enter PIN" aria-label="Enter PIN" type="password"><div class="betaKeypad">'+['1','2','3','4','5','6','7','8','9','⌫','0','ENTER'].map(k=>'<button data-pin="'+k+'">'+k+'</button>').join('')+'</div><div id="betaATMStatus" role="status"></div></div>','<button onclick="deposit();showATM()">Deposit</button><button onclick="withdraw();showATM()">Withdraw</button>'+(beta.games?'<button onclick="betaMiniGame()">Games</button>':'')+(beta.document?'<button onclick="betaMystery()">Document</button>':'')+'<button onclick="closePanel()">Back</button>','Bank');
    const input=document.getElementById('betaPin');
    document.querySelectorAll('[data-pin]').forEach(el=>el.onclick=()=>{const k=el.dataset.pin;if(k==='ENTER')submitATM();else if(k==='⌫')input.value=input.value.slice(0,-1);else if(input.value.length<4)input.value+=k;});
    input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();submitATM();}});
  }
  function submitATM(){
    const input=document.getElementById('betaPin');if(!input)return;
    const pin=input.value;input.value='';
    const status=document.getElementById('betaATMStatus');
    if(!Object.hasOwn(codes,pin)||beta.used.includes(pin)){status.textContent='Transaction complete.';return;}
    beta.used.push(pin);codes[pin]();
    if(pin==='8080'&&beatTimer){stopStreetBeat();startStreetBeat();}
    renderAll(); // may open the rank milestone; do not cover it
    if(document.getElementById('betaPin')){showATM();document.getElementById('betaATMStatus').textContent='Transaction complete.';}
  }
  function betaMystery(){showPanel('MYSTERIOUS DOCUMENT','','A torn note. Someone has been watching the markets.','<button onclick="showATM()">Back</button>','Cutscene');}
  function betaCutscene(overlay,title,tag){
    if(title==='YOU BECAME THE PU$HER'){
      const btn=document.createElement('button');btn.textContent='ONE PU$HER TO ANOTHER';btn.onclick=showCodeDocument;overlay.querySelector('.comic').append(btn);return;
    }
    if(!/Comic Event|Rare Street Contact|Street (Luck|Karma|Threat|Danger)|Cutscene|Street Contact|Empire Milestone/i.test(tag)||beta.clueDay===day||Math.random()>.34)return;
    beta.clueDay=day;
    const p=Object.keys(codes).filter(k=>!beta.used.includes(k));if(!p.length)return;
    const clue=document.createElement('small');clue.className='betaClue';clue.textContent='Margin note: '+p[rand(0,p.length-1)];overlay.querySelector('.comicText')?.append(clue);
  }
  function showCodeDocument(){
    if(!empireWinSeen)return;
    const doc='<div class="betaPaper"><h3>One Pu$her to Another</h3>'+Object.entries(codeDescriptions).map(([pin,desc])=>'<div>'+pin+' — '+desc+'</div>').join('')+'</div>';
    showPanel('ONE PU$HER TO ANOTHER','',doc,'<button onclick="closePanel();renderAll()">Keep Living</button>','Earned document');
  }
  function storageLimit(){return beta.doubleStorage?120:60;}
  function showStorageNetwork(){
    if(gameEnded)return;
    const list=cities.map(place=>'<div class="betaStorageRow"><strong>'+place+'</strong><span>'+goodsCount(storage[place])+' / '+storageLimit()+'</span>'+(place===city?'<button onclick="storeGoods()">Store</button><button onclick="takeGoods()">Take</button>':(beta.allStorage?'<button onclick="remoteTake('+cities.indexOf(place)+')">Retrieve</button>':'')+'<button onclick="travel(\''+place+'\')">Cab</button>')+'</div>').join('');
    showPanel('STORAGE NETWORK',storageBg[city],list,'<button onclick="closePanel()">Street</button><button onclick="showPriceHub()">Price Board</button>','Local storage');
  }
  const originalStore=storeGoods;
  storeGoods=function(){if(goodsCount(storage[city])+goodsCount(inventory)>storageLimit()){log('Storage full. Take or sell some goods.','bad');return;}originalStore();};
  function remoteTake(i){
    if(!beta.allStorage)return;
    const place=cities[i], stock=storage[place]||{};
    let space=Math.max(0,effectiveCarryLimit()-goodsCount(inventory));
    Object.keys(stock).forEach(k=>{const n=Math.min(space,stock[k]);stock[k]-=n;space-=n;if(n)inventory[k]=(inventory[k]||0)+n;if(!stock[k])delete stock[k];});
    renderAll();showStorageNetwork();
  }
  function showHideout(){
    if(gameEnded)return;
    showPanel(beta.hidden?'SECRET HIDEOUT':'HIDEOUT',cityBg[city],'Lay low. Let the heat fall while the markets keep moving.','<button onclick="betaRest()">Lay Low · 1 Day</button><button onclick="betaMiniGame()">Play Cards</button>'+(beta.mode?'<button onclick="betaMiniGame(true)">Secret Mode</button>':'')+'<button onclick="closePanel()">Return to Street</button>','Safe room');
  }
  function betaRest(){day++;heat=Math.max(0,heat-(beta.hidden?25:15));health=Math.min(100,health+8);refreshPrices();renderAll();showHideout();}
  let gamePickDay=-1;
  function betaMiniGame(secret=false){
    if(gameEnded)return;
    const choices=[1,2,3,4,5].map(n=>'<button onclick="betaCard('+n+','+(!!secret)+')">Card '+n+'</button>').join('');
    showPanel(secret?'SECRET MODE':'HIDEOUT CARDS','','Pick a card. One is lucky. One round per day.',choices+'<button onclick="showHideout()">Back</button>','Mini-game');
  }
  function betaCard(n,secret){
    if(gamePickDay===day||beta.gamePickDay===day){showPanel('CARDS','','Come back tomorrow.','<button onclick="showHideout()">Back</button>','Mini-game');return;}
    gamePickDay=day;beta.gamePickDay=day;const win=n===rand(1,5);if(win)cash+=secret?250:100;renderAll();
    showPanel('CARDS','',win?'Lucky card. '+money(secret?250:100):'No luck today.','<button onclick="showHideout()">Back</button>','Mini-game');
  }
  function installBeta(){
    const css=document.createElement('style');css.textContent='#streetComicBtn{display:none!important}.betaSell{background:#247941!important;color:#fff!important;font-weight:900!important}.btnGold{font-weight:900!important}.betaForecast{font-size:12px;color:#e0d8b6;margin:4px 0}.marketSignal{font-weight:800;color:#ffe080}.betaStorageRow{display:grid;grid-template-columns:1fr auto;gap:6px;border-bottom:1px solid #544523;padding:8px 0}.betaKeypad{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.betaATM input{width:100%;padding:12px;font-size:20px;text-align:center;background:#111;color:#fff;border:1px solid #d4af37;margin:8px 0}.betaClue{display:block;text-align:right;opacity:.65;font-family:monospace;font-size:12px;margin-top:8px}.betaPaper{background:#e7d9b2;color:#27211a;padding:16px;font:italic 16px/1.6 cursive;text-align:left}.betaRetro #game{image-rendering:pixelated;filter:contrast(1.13) saturate(.65)}.betaPrimary{display:flex;gap:8px;position:sticky;bottom:0;z-index:20;background:#090909;padding:8px;border-top:1px solid #d4af37}.betaPrimary button{flex:1;min-height:44px}.betaTabs{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.betaTabs button{flex:1;min-height:42px}';document.head.append(css);
    const game=document.getElementById('game'), deck=document.querySelector('.bottom');
    document.querySelectorAll('.action,button').forEach(e=>{if(e.textContent.trim().toUpperCase()==='STREET COMIC')e.remove();});
    if(deck){
      const nav=document.createElement('div');nav.className='betaTabs';nav.innerHTML='<button onclick="document.getElementById(\'marketWrap\').scrollIntoView({block:\'start\'})">Market Exchange</button><button onclick="showStorageNetwork()">Storage Network</button><button onclick="showATM()">ATM</button><button onclick="showHideout()">Hideout</button><button onclick="showPriceHub()">Street Wire / Prices</button><button id="betaDocument" hidden onclick="showCodeDocument()">Document</button>';deck.before(nav);
      const primary=document.createElement('div');primary.className='betaPrimary';primary.innerHTML='<button onclick="stay()">STAY</button><button onclick="showTravel()">TRAVEL</button>';game.append(primary);
    }
    const hdr=document.querySelector('.drawer .miniHead');if(hdr){const btn=document.createElement('button');btn.textContent='MARKET';btn.onclick=()=>document.getElementById('marketWrap').scrollIntoView({block:'start'});hdr.append(btn);}
    const oldRender=renderAll;renderAll=function(){oldRender();const doc=document.getElementById('betaDocument');if(doc)doc.hidden=!empireWinSeen;};
    const oldGuide=document.getElementById('guidePanel');
    if(oldGuide){const p=document.createElement('p');p.style.cssText='font-size:14px;color:#e8da9f';p.textContent='Quick start: Buy low, sell high. STAY changes prices. TRAVEL takes a cab to another storage district. Use the Market Exchange, watch heat, and rest at Hideout. Street rumors may be wrong.';oldGuide.prepend(p);}
    const intelEl=document.getElementById('intel');if(intelEl)intelEl.setAttribute('aria-label','Street Wire');
  }
  Object.assign(window,{showATM,showStorageNetwork,showHideout,betaRest,betaMiniGame,betaCard,remoteTake,showCodeDocument,betaMystery});

  syncCurrentMarket();
  addGameBar();
  updateActionDeck();
  updateHandbook();
  installComedianTestMode();
  installMarketManTestMode();
  installKeyboardSupport();
  installSaveTransfer();
  installBeta();
})();
