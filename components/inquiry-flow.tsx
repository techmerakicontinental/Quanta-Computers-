"use client";
import { useState, useRef } from "react";
import { Gamepad2, PenTool, Code2, BarChart3, Cpu, Server, ArrowRight, X } from "lucide-react";
import { inquiryEmail, budgets, purposes, timings } from "@/lib/inquiry";
import { mobile } from "@/lib/registration";
import { sendInquiry } from "@/app/inquiry";
import "./inquiry.css";

const icons = [Gamepad2, PenTool, Code2, BarChart3, Cpu, Server];

export function InquiryFlow({name="",phone="",email=""}:{email?:string;name?:string;phone?:string}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [purpose,setPurpose] = useState("");
  const [step,setStep] = useState(1);
  const [budget,setBudget] = useState("");
  const [amount,setAmount] = useState("");
  const [timing,setTiming] = useState("");
  const [contact,setContact] = useState(name);
  const [address,setAddress] = useState(email);
  const [number,setNumber] = useState(phone);
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);

  function move(next:number){
    setError(""); setStep(next);
    dialog.current?.scrollTo(0,0);
    dialog.current?.focus();
  }

  async function submit(){
    if (!budget) return setError("Please choose a budget to continue.");
    if (budget===budgets[4] && !/^[1-9]\d{0,8}$/.test(amount)) return setError("Enter a positive budget in whole rupees, up to 9 digits.");
    if (step===1) return move(2);
    if (!timing) return setError("Choose when you plan to buy.");
    if (!/\p{L}/u.test(contact)) return setError("Enter your name.");
    if (!inquiryEmail.safeParse(address).success) return setError("Enter a valid email address.");
    if (!mobile.safeParse(number).success) return setError("Enter a valid 10-digit Indian mobile number.");
    setBusy(true);
    try {
      const message=await sendInquiry({purpose,budget,amount,timing,name:contact,email:address,phone:number});
      if (message) setError(message);
      else move(3);
    } catch {setError("Connection interrupted. Please check your connection.");}
    finally {setBusy(false);}
  }

  return <section className="shell section use-cases" id="pc-inquiry">
    <div className="sectionhead"><div>
      <div className="eyebrow">Request a custom quote</div>
      <h2>What do you want <span>your PC to do?</span></h2>
      <p>Choose your main use. Then share your budget and buying timeline so we can recommend parts that suit you.</p>
    </div></div>
    <div className="use-grid">{purposes.map((label,i)=>{
      const Icon=icons[i];
      return <button type="button" key={label} style={{backgroundImage:"url(/use-"+i+".webp)"}}
        onClick={()=>{setPurpose(label);setBudget("");setAmount("");setTiming("");move(1);dialog.current?.showModal()}}>
        <Icon size={24} aria-hidden="true"/><strong>{label}</strong><ArrowRight size={18} aria-hidden="true"/>
      </button>
    })}</div>
    <dialog className="quote" ref={dialog} aria-labelledby="quote-title" onCancel={e=>{if(busy)e.preventDefault()}}>
      <button type="button" className="quote-close" aria-label="Close inquiry" disabled={busy} onClick={()=>dialog.current?.close()}><X size={20}/></button>
      {step===3 ? <div role="status"><h2 id="quote-title">Inquiry received</h2><p>We saved your request for {purpose}. Our team can now contact you about your build.</p>
        <button className="btn" onClick={()=>dialog.current?.close()}>Done</button></div> :
      <form noValidate onSubmit={e=>{e.preventDefault();void submit()}} onChange={()=>setError("")}>
        <b>STEP {step} OF 2 · {purpose}</b>
        <progress value={step} max={2} aria-label="Inquiry progress"/>
        <h2 id="quote-title">{step===1?"What’s your budget?":"When do you plan to buy?"}</h2>
        <p>{step===1?"A rough range is fine.":"This helps us plan your build and delivery."}</p>
        <fieldset disabled={busy} key={step} aria-labelledby="quote-title">
          {(step===1?budgets:timings).map(option=><label key={option}>{option}
            <input type="radio" name="choice" checked={(step===1?budget:timing)===option}
              onChange={()=>step===1?setBudget(option):setTiming(option)}/>
          </label>)}
          {step===1 && budget===budgets[4] && <label>Custom amount (₹)<input inputMode="numeric" maxLength={9} placeholder="75000" value={amount} onChange={e=>setAmount(e.target.value)}/></label>}
          {step===2 && <>
            <p>Budget · {budget===budgets[4]?"₹"+Number(amount).toLocaleString("en-IN"):budget}</p>
            <label>Your name<input autoComplete="name" maxLength={100} placeholder="Full name" value={contact} onChange={e=>setContact(e.target.value)}/></label>
            <label>Email address<input type="email" required autoComplete="email" placeholder="you@example.com" value={address} maxLength={254} onChange={e=>setAddress(e.target.value)}/></label>
            <label>Mobile number<input type="tel" autoComplete="tel" placeholder="98765 43210" value={number} maxLength={20} onChange={e=>setNumber(e.target.value)}/></label>
            <small>We’ll use these details to contact you about this inquiry.</small>
          </>}
        </fieldset>
        {error && <p role="alert">{error}</p>}
        <div className="quote-actions">
          <button type="button" className="btn secondary" disabled={busy} onClick={()=>step===1?dialog.current?.close():move(1)}>Back</button>
          <button className="btn" disabled={busy}>{busy?"Sending…":step===1?"Next":"Submit inquiry"}</button>
        </div>
      </form>}
    </dialog>
  </section>
}
