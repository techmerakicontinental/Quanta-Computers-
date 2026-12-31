"use client";
import Link from "next/link";
import { useRef,useState,useEffect } from "react";
import { ChevronLeft,ChevronRight,Star,X,MessageSquare } from "lucide-react";
import { submitReview } from "@/app/review";
import "./reviews.css";

type Review={id:string;name:string;date:string;rating:number;product:string;text:string};
function Stars({value}:{value:number}){
  return <span className="rating-stars" role="img" aria-label={value+" out of 5"}>
    {[1,2,3,4,5].map(i=><Star key={i} size={16} fill={i<=Math.round(value)?"#ffb300":"none"}/>)}
  </span>;
}
function Card({review:r}:{review:Review}){
  const [open,setOpen]=useState(false);
  return <article>
    <div className="reviewBy"><span className="review-initial">{Array.from(r.name)[0]}</span>
    <div><strong>{r.name}</strong><small>{r.date}</small></div><Stars value={r.rating}/></div>
    <b>{r.product}</b>
    <p>{!open && r.text.length>135?r.text.slice(0,135)+"…":r.text}</p>
    {r.text.length>135&&<button aria-expanded={open} onClick={()=>setOpen(!open)}>{open?"Show less":"See more"}</button>}
  </article>;
}
export function ReviewPanel({signedIn,reviews,count,average,products}:{signedIn:boolean;products:{id:string;name:string}[];reviews:Review[];count:number;average:number|null}){
  const dialog=useRef<HTMLDialogElement>(null);
  const rail=useRef<HTMLDivElement>(null);
  const [limits,setLimits]=useState([true,true]);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [sent,setSent]=useState(false);
  useEffect(()=>{
    const el=rail.current;
    if(!el) return;
    const update=()=>setLimits([el.scrollLeft<2,el.scrollLeft+el.clientWidth>=el.scrollWidth-2]);
    const observer=new ResizeObserver(update);
    observer.observe(el);
    el.addEventListener("scroll",update);
    return ()=>{observer.disconnect();el.removeEventListener("scroll",update)};
  },[reviews]);
  return <section id="reviews" aria-label="Customer reviews">
    <div className="shell">
      <div className="sectionhead">
        <div><div className="eyebrow">Quanta Computers</div><h2>Customer reviews</h2>
        {average!==null&&<div className="rating-score"><strong>{average.toFixed(1)}</strong><Stars value={average}/>{count} {count===1?"review":"reviews"}</div>}</div>
        {signedIn?<button className="btn" onClick={()=>{setMessage("");setSent(false);dialog.current?.showModal()}}>Leave a Review</button>:<Link className="btn" href="/login?next=reviews">Leave a Review</Link>}
      </div>
      {count===0?<div className="review-empty"><MessageSquare size={26}/><div><strong>Be the first to leave a review</strong><p>Tell other shoppers how your PC or components perform.</p></div></div>:
      <div className="review-frame">
        <div ref={rail} className="review-rail">{reviews.map(r=><Card key={r.id} review={r}/>)}</div>
        {!limits.every(Boolean)&&[ChevronLeft,ChevronRight].map((Icon,i)=><button key={i} disabled={limits[i]} aria-label={i?"Next reviews":"Previous reviews"} onClick={()=>{
          const el=rail.current;
          if(el)el.scrollBy({left:(i?1:-1)*((el.firstElementChild?.getBoundingClientRect().width??0)+16)});
        }}><Icon size={20}/></button>)}
      </div>}
      {signedIn&&<dialog ref={dialog} className="quote" aria-label="Leave a Review">
        <button className="quote-close" disabled={busy} aria-label="Close" onClick={()=>dialog.current?.close()}><X/></button>
        <h2>Leave a Review</h2>
        {sent?<p role="status">Thank you. Your review is awaiting approval.</p>:<form onSubmit={async e=>{
          e.preventDefault();
          const form=e.currentTarget;
          setBusy(true);
          try{
            const error=await submitReview(new FormData(form));
            if(error)setMessage(error);
            else {form.reset();setSent(true)}
          }catch{setMessage("Unable to submit. Please try again.")}
          finally{setBusy(false)}
        }}>
          <label>Product<select name="productId" required defaultValue=""><option value="">Choose a product</option>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <label>Rating<select name="rating" required defaultValue=""><option value="">Choose stars</option>{[5,4,3,2,1].map(n=><option key={n} value={n}>{n} / 5</option>)}</select></label>
          <textarea name="body" aria-label="Your review" placeholder="What was your experience?" required maxLength={1500}/>
          <p>Your review will be public after approval. Leave out personal details.</p>
          {message&&<p role="alert">{message}</p>}
          <button className="btn" disabled={busy}>{busy?"Submitting…":"Submit review"}</button>
        </form>}
      </dialog>}
    </div>
  </section>
}
