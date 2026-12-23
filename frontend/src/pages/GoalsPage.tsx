import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { currentErzurumMonth,isAllowedMonth } from "../utils/period";
import { GoalPanel,SavingsPanel } from "../components/GoalSavingsPanels";
import "./Reports.css";

export function GoalsPage() {
  const current=currentErzurumMonth();
  const [params]=useSearchParams();
  const requested=params.get("month");
  const [month,setMonth]=useState(requested && isAllowedMonth(requested,current)?requested:current);
  return <section className="carbon-page carbon-reports">
    <h2>Hedef Yönetimi</h2>
    <p className="carbon-muted">Aylık karbon hedefinizi belirleyin ve geçmiş dönemlere göre gözlenen tüketim farklarını takip edin.</p>
    <section className="carbon-card"><label className="carbon-month">Ay seçin<input type="month" max={current} value={month} onChange={e=>setMonth(e.target.value)}/></label></section>
    {isAllowedMonth(month,current)?<><GoalPanel key={"goal:"+month} month={month}/><SavingsPanel key={"savings:"+month} month={month}/></>:<p role="alert" className="carbon-error">Geçerli bir ay seçin.</p>}
  </section>;
}
