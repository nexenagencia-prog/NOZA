import test from 'node:test';
import assert from 'node:assert/strict';
import {buildMeetingFeedback} from './meeting-feedback.mjs';
test('never invent scores or attribute another speaker to the user',()=>{const r=buildMeetingFeedback([{speakerId:'a',text:'Qual é o prazo?'},{speakerId:'b',text:'Uma semana.'}],'a');assert.equal(r.counts.personalSegments,1);assert.equal(r.counts.possibleQuestions,1);assert.equal(r.counts.speakers,2);assert.deepEqual(r.skills,[]);});
test('empty meeting produces no observations or ratings',()=>{const r=buildMeetingFeedback([],'a');assert.equal(r.counts.personalWords,0);assert.deepEqual(r.observations,[]);assert.deepEqual(r.skills,[]);});
