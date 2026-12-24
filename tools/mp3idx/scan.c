#include <stdio.h>
#include <stdlib.h>
#include <string.h>
static int B1[]={0,32,40,48,56,64,80,96,112,128,160,192,224,256,320},B2[]={0,8,16,24,32,40,48,56,64,80,96,112,128,144,160};
static int fr(unsigned char*d,long n,long p,int*sr,int*spf,int*br){ if(p+4>n||d[p]!=0xff||(d[p+1]&0xe0)!=0xe0)return 0; int v=(d[p+1]>>3)&3,l=(d[p+1]>>1)&3,b=d[p+2]>>4,s=(d[p+2]>>2)&3; if(v==1||l!=1||!b||b==15||s==3)return 0; int S[]={44100,48000,32000}; *sr=S[s]>>(v==3?0:v==2?1:2); *br=(v==3?B1:B2)[b]; *spf=v==3?1152:576; return (v==3?144:72)*(*br)*1000/ *sr+((d[p+2]>>1)&1);}
/* المخرج: موضع أول إطار، ثم موضع كل ثانية */
int main(int c,char**a){FILE*f=fopen(a[1],"rb");fseek(f,0,2);long n=ftell(f);rewind(f);unsigned char*d=malloc(n);n=fread(d,1,n,f);long p=0;if(n>10&&!memcmp(d,"ID3",3))p=10+((d[6]&127)<<21|(d[7]&127)<<14|(d[8]&127)<<7|(d[9]&127));
int sr,sp,br;double t=0;int k=0,first=1;long junk=0;while(p<n){int L=fr(d,n,p,&sr,&sp,&br);int s2,q2,b2;if(!L||(p+L<n-4&&!fr(d,n,p+L,&s2,&q2,&b2)&&first)){p++;junk++;continue;}
 if(first){first=0;int v=(d[p+1]>>3)&3,m=(d[p+3]>>6)==3;long x=p+4+(v==3?(m?17:32):(m?9:17));if(!memcmp(d+x,"Xing",4)||!memcmp(d+x,"Info",4)){p+=L;continue;}}
 while(k<=t+1e-9){printf("%ld ",p);k++;} t+=(double)sp/sr;p+=L;}
printf("\n%.3f %ld %ld\n",t,junk,n);}
