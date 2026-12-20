/* Zero-output tap. Four short blocks go to the local onset detector.
   Never copy an input channel to an output channel. */
class LocalAttacks extends AudioWorkletProcessor{
  constructor(){super();this.buf=new Float32Array(512);this.i=0;this.t=0}
  process(inputs,outputs){
    for(const channel of outputs[0]||[])channel.fill(0);
    const input=inputs[0]?.[0];if(!input)return true;
    for(let j=0;j<input.length;j++){
      if(!this.i)this.t=(currentFrame+j)/sampleRate;
      this.buf[this.i++]=input[j];
      if(this.i===this.buf.length){
        this.port.postMessage({v:this.buf,t:this.t},[this.buf.buffer]);this.buf=new Float32Array(512);this.i=0;
      }
    }
    return true
  }
}
registerProcessor('openjam-tap',LocalAttacks);
