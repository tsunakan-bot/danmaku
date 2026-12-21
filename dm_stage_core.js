const DanmakuStageManager = {
  stages: [],
  register(stageObj) {
    if (!this.stages.some(s => s.title === stageObj.title)) {
      this.stages.push(stageObj);
    }
  },
  get(idx) {
    return this.stages.at(idx) || this.stages.at(0);
  },
  renderMenuButtons() {
    const box = document.getElementById("story-stage-btns");
    if (!box) return;
    box.innerHTML = "";
    this.stages.forEach((st, idx) => {
      const btn = document.createElement("button");
      btn.className = "btn primary";
      btn.style.cssText = `background:${st.btnColor || "#d63031"}; border:1px solid rgba(255,255,255,0.25);`;
      btn.textContent = st.title;
      btn.onclick = () => startStoryMode(idx);
      box.appendChild(btn);
    });
  }
};
