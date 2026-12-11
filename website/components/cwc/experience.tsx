'use client';
import {useEffect} from 'react';
import {usePathname} from 'next/navigation';
export function openQuote(model?:string){window.dispatchEvent(new CustomEvent('cwc:quote',{detail:{model}}))}
export function openComplaint(){window.dispatchEvent(new Event('cwc:complaint'))}
export function openPartner(){window.dispatchEvent(new Event('cwc:partner'))}
export default function Experience(){const path=usePathname();useEffect(()=>{const nodes=document.querySelectorAll('.reveal');if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target)}}),{threshold:.1});nodes.forEach(n=>{n.classList.add('will-reveal');observer.observe(n)});return()=>observer.disconnect()},[path]);return null}
