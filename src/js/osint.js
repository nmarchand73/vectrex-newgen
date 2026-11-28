/*
JSVecX : Reworked more canvas and vector stylish version by DrSnuggles 2020
JavaScript port of the VecX emulator by raz0red. Copyright (C) 2010-2019 raz0red
The original C version was written by Valavan Manohararajah (http://valavan.net/vectrex.html)
*/
mstest = [];
function osint()
{
    this.vecx = null;

    /* the emulators heart beats at 20 milliseconds */
    this.EMU_TIMER = 20; // used in vecx.js

    //static long screen_x;
    this.screen_x = 0;
    //static long screen_y;
    this.screen_y = 0;
    //static long scl_factor;
    this.scl_factor = 0;
    this.off_x = 0; // centring of the picture in the canvas
    this.off_y = 0;
    //static DWORD color_set[VECTREX_COLORS];
    //this.color_set = new Array(Globals.VECTREX_COLORS);

    //this.bytes_per_pixel = 4;
    this.snap = new Int32Array(5 * 512); // the vectors of the last render (colour, x0, y0, x1, y1), for the SVG export
    this.snapN = 0;
    this.pens = null; // one pen per intensity, rebuilt when the beam width or the gamma changes
    this.pensKey = "";
    this.lum = 0.5;
    this.gam = 2.2;
    this.beam = 1; // beam width in canvas pixels (crt.js and toggleQuality() set it)

    this.osint_updatescale = function()
    {
        // Exact fit, not the original integer division: with a scale of 24 instead of 24.96 the picture was 4% too big
        // and anchored top left, so it looked pushed to the right and down and cropped. The leftover (the canvas
        // aspect is rounded to whole pixels) is split evenly so the picture is centred.
        this.scl_factor = Math.max(Globals.ALG_MAX_X / this.screen_x, Globals.ALG_MAX_Y / this.screen_y);
        this.off_x = (this.screen_x - Globals.ALG_MAX_X / this.scl_factor) / 2;
        this.off_y = (this.screen_y - Globals.ALG_MAX_Y / this.scl_factor) / 2;
    }

    //static int osint_defaults (void)
    this.osint_defaults = function()
    {
        this.osint_updatescale();

        return 0;
    }
    /*
    this.osint_gencolors = function()
    {
        for( var c = 0; c < Globals.VECTREX_COLORS; c++ )
        {
            var rcomp = c * 256 / Globals.VECTREX_COLORS >> 0; // raz
            var gcomp = c * 256 / Globals.VECTREX_COLORS >> 0; // raz
            var bcomp = c * 256 / Globals.VECTREX_COLORS >> 0; // raz

            this.color_set[c] = new Array(3);
            this.color_set[c][0] = rcomp;
            this.color_set[c][1] = gcomp;
            this.color_set[c][2] = bcomp;
        }
    }
    */

    //static einline unsigned char *osint_pixelptr (long x, long y)
    /*
    this.osint_pixelindex = function( x, y )
    {
        return ( y * this.lPitch ) + ( x * this.bytes_per_pixel );
    }
    */

    this.osint_clearscreen = function()
    {
      /*
        for( var x = 0; x < ( this.screen_y * this.lPitch ); x++ )
        {
            if( ( x + 1 ) % 4 )
            {
                this.imageData.data[x] = 0;
            }
        }

        this.ctx.putImageData(this.imageData, 0, 0);
      */
      this.ctx.clearRect(0, 0, this.screen_x, this.screen_y);
    }

    /* draw a line with a slope between 0 and 1.
     * x is the "driving" axis. x0 < x1 and y0 < y1.
     */
    //static void osint_linep01 (long x0, long y0, long x1, long y1, unsigned char color)
    /*
    this.osint_linep01 = function( x0, y0, x1, y1, color )
    {
        var data = this.data;
        var color_set = this.color_set;
        var lPitch = this.lPitch;
        var bytes_per_pixel = this.bytes_per_pixel;

        var dx = ( x1 - x0 );
        var dy = ( y1 - y0 );
        var i0 = x0 / this.scl_factor >> 0; // raz
        var i1 = x1 / this.scl_factor >> 0; // raz
        var j = y0 / this.scl_factor >> 0; // raz
        var e = dy * (this.scl_factor - (x0 % this.scl_factor)) -
            dx * (this.scl_factor - (y0 % this.scl_factor));
        dx *= this.scl_factor;
        dy *= this.scl_factor;

        var idx = this.osint_pixelindex(i0, j);

        for( ; i0 <= i1; i0++ )
        {
            data[idx] = color_set[color][0];
            data[idx + 1] = color_set[color][1];
            data[idx + 2] = color_set[color][2];

            if( e >= 0 )
            {
                idx += lPitch;
                e -= dx;
            }

            e += dy;
            idx += bytes_per_pixel;
        }
    }
    */
    /* draw a line with a slope between 1 and +infinity.
     * y is the "driving" axis. y0 < y1 and x0 < x1.
     */
    //static void osint_linep1n (long x0, long y0, long x1, long y1, unsigned char color)
    /*
    this.osint_linep1n = function( x0, y0, x1, y1, color )
    {
        var data = this.data;
        var color_set = this.color_set;
        var lPitch = this.lPitch;
        var bytes_per_pixel = this.bytes_per_pixel;

        var dx = ( x1 - x0 );
        var dy = ( y1 - y0 );
        var i0 = y0 / this.scl_factor >> 0; // raz
        var i1 = y1 / this.scl_factor >> 0; // raz
        var j = x0 / this.scl_factor >> 0; // raz
        var e = dx * (this.scl_factor - (y0 % this.scl_factor)) -
            dy * (this.scl_factor - (x0 % this.scl_factor));
        dx *= this.scl_factor;
        dy *= this.scl_factor;

        var idx = this.osint_pixelindex(j, i0);

        for( ; i0 <= i1; i0++ )
        {
            data[idx] = color_set[color][0];
            data[idx + 1] = color_set[color][1];
            data[idx + 2] = color_set[color][2];

            if( e >= 0 )
            {
                idx += bytes_per_pixel;
                e -= dy;
            }

            e += dx;
            idx += lPitch;
        }
    }
    */
    /* draw a line with a slope between 0 and -1.
     * x is the "driving" axis. x0 < x1 and y1 < y0.
     */

    //static void osint_linen01 (long x0, long y0, long x1, long y1, unsigned char color)
    /*
    this.osint_linen01 = function( x0, y0, x1, y1, color )
    {
        var data = this.data;
        var color_set = this.color_set;
        var lPitch = this.lPitch;
        var bytes_per_pixel = this.bytes_per_pixel;

        var dx = ( x1 - x0 );
        var dy = ( y0 - y1 );
        var i0 = x0 / this.scl_factor >> 0; // raz
        var i1 = x1 / this.scl_factor >> 0; // raz
        var j = y0 / this.scl_factor >> 0; // raz
        var e = dy * (this.scl_factor - (x0 % this.scl_factor)) -
            dx * (y0 % this.scl_factor);
        dx *= this.scl_factor;
        dy *= this.scl_factor;

        var idx = this.osint_pixelindex(i0, j);

        for( ; i0 <= i1; i0++ )
        {
            data[idx] = color_set[color][0];
            data[idx + 1] = color_set[color][1];
            data[idx + 2] = color_set[color][2];

            if( e >= 0 )
            {
                idx -= lPitch;
                e -= dx;
            }

            e += dy;
            idx += bytes_per_pixel;
        }
    }
    */
    /* draw a line with a slope between -1 and -infinity.
     * y is the "driving" axis. y0 < y1 and x1 < x0.
     */

    //static void osint_linen1n (long x0, long y0, long x1, long y1, unsigned char color)
    /*
    this.osint_linen1n = function( x0, y0, x1, y1, color )
    {
        var data = this.data;
        var color_set = this.color_set;
        var lPitch = this.lPitch;
        var bytes_per_pixel = this.bytes_per_pixel;

        var dx = ( x0 - x1 );
        var dy = ( y1 - y0 );
        var i0 = y0 / this.scl_factor >> 0; // raz
        var i1 = y1 / this.scl_factor >> 0; // raz
        var j = x0 / this.scl_factor >> 0; // raz
        var e = dx * (this.scl_factor - (y0 % this.scl_factor)) -
            dy * (x0 % this.scl_factor);
        dx *= this.scl_factor;
        dy *= this.scl_factor;

        var idx = this.osint_pixelindex(j, i0);

        for( ; i0 <= i1; i0++ )
        {
            data[idx] = color_set[color][0];
            data[idx + 1] = color_set[color][1];
            data[idx + 2] = color_set[color][2];

            if( e >= 0 )
            {
                idx -= bytes_per_pixel;
                e -= dy;
            }

            e += dx;
            idx += lPitch;
        }
    }
    */
    //static void osint_line (long x0, long y0, long x1, long y1, unsigned char color)
    /*
    this.osint_line = function( x0, y0, x1, y1, color )
    {
        if( x1 > x0 )
        {
            if( y1 > y0 )
            {
                if( (x1 - x0) > (y1 - y0) )
                {
                    this.osint_linep01(x0, y0, x1, y1, color);
                }
                else
                {
                    this.osint_linep1n(x0, y0, x1, y1, color);
                }
            }
            else
            {
                if( (x1 - x0) > (y0 - y1) )
                {
                    this.osint_linen01(x0, y0, x1, y1, color);
                }
                else
                {
                    this.osint_linen1n(x1, y1, x0, y0, color);
                }
            }
        }
        else
        {
            if( y1 > y0 )
            {
                if( (x0 - x1) > (y1 - y0) )
                {
                    this.osint_linen01(x1, y1, x0, y0, color);
                }
                else
                {
                    this.osint_linen1n(x0, y0, x1, y1, color);
                }
            }
            else
            {
                if( (x0 - x1) > (y0 - y1) )
                {
                    this.osint_linep01(x1, y1, x0, y0, color);
                }
                else
                {
                    this.osint_linep1n(x1, y1, x0, y0, color);
                }
            }
        }
    }
    */
    this.buildPens = function( key )
    {
        this.pens = new Array(128);
        for( var i = 0; i < 128; i++ )
        {
            var col = Math.pow(i / 127, this.gam);
            this.pens[i] = { style: "rgba(255, 255, 255, " + col + ")", width: this.beam * (0.7 + 0.6 * col) };
        }
        this.pensKey = key;
    }

    // the last render as "colour,x0,y0[,x1,y1]" strings (a dot has no end point), built only when asked for
    this.currentImage = function()
    {
        var out = [];
        for( var i = 0; i < this.snapN; i++ )
        {
            var k = i * 5;
            var snap = this.snap;
            out.push( snap[k] === undefined ? "" :
                ( snap[k + 1] === snap[k + 3] && snap[k + 2] === snap[k + 4] ?
                    snap[k] + "," + snap[k + 1] + "," + snap[k + 2] :
                    snap[k] + "," + snap[k + 1] + "," + snap[k + 2] + "," + snap[k + 3] + "," + snap[k + 4] ) );
        }
        return out;
    }

    this.osint_render = function()
    {
        //var vector_erse_cnt = this.vecx.vector_erse_cnt;
        //var vectors_erse = this.vecx.vectors_erse;
        var vector_draw_cnt = this.vecx.vector_draw_cnt;
        var vectors_draw = this.vecx.vectors_draw;
        var v = 0;
        var erse = null;
        var draw = null;
        var vectrexColors = Globals.VECTREX_COLORS;
        var ctx = this.ctx;

        ctx.globalCompositeOperation = "source-over";
        ctx.beginPath();
        ctx.lineWidth = 1;
        ctx.strokeStyle = ctx.fillStyle = "rgba(0,0,0,"+ this.lum +")"; //0.5 was quite OK
        /*
        for( v = 0; v < vector_erse_cnt; v++ )
        {
            erse = vectors_erse[v];
            if( erse.color != vectrexColors )
            {
                //this.osint_line(erse.x0, erse.y0, erse.x1, erse.y1, 0);
                if (erse.x0 === erse.x1 && erse.y0 === erse.y1) {
                  // dot
                  ctx.fillRect(erse.x0/this.scl_factor,erse.y0/this.scl_factor,1,1);
                } else {
                  // line
                  ctx.moveTo(erse.x0/this.scl_factor, erse.y0/this.scl_factor);
                  ctx.lineTo(erse.x1/this.scl_factor, erse.y1/this.scl_factor);
                }

            }
        }
        */

        // DrSnuggles: clear all
        //ctx.clearRect(0, 0, this.screen_x, this.screen_y);
        ctx.fillRect(0, 0, this.screen_x, this.screen_y); // decay style clear
        ctx.stroke();

        // DrSnuggles: draw lines
        //ctx.beginPath();
        //ctx.lineWidth = 1;
        // would prever VML for size reason but will take SVG for compat reasons
        // actually prop. test format
        // cCOLOR,x0,y0 = draws dot at x,y color
        // lCOLOR,x0,y0,x1,y1 } should combine that again
        this.snapN = 0;
        // the beam adds light: where vectors join or cross the spot is brighter, like on the tube
        ctx.setTransform(1, 0, 0, 1, this.off_x, this.off_y);
        ctx.globalCompositeOperation = "lighter";
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        var key = this.beam + "/" + this.gam;
        if (this.pensKey !== key) this.buildPens(key);
        var pens = this.pens;
        var snap = this.snap;
        if (snap.length < 5 * vector_draw_cnt) {
          snap = this.snap = new Int32Array(5 * (vector_draw_cnt + 256));
        }
        var s = 0;
        var scl = 1 / this.scl_factor;
        var lastPen = -1;
        var pen = null;
        for( v = 0; v < vector_draw_cnt; v++ )
        {
          draw = vectors_draw[v];
          ctx.beginPath();

          // intensity 0..127: the pen (colour and the width the spot swells to) is looked up, not built
          var level = draw.color;
          if (level !== lastPen) {
            pen = pens[level < 0 ? 0 : level > 127 ? 127 : level | 0];
            ctx.strokeStyle = ctx.fillStyle = pen.style;
            ctx.lineWidth = pen.width;
            lastPen = level;
          }

          snap[s++] = draw.color;
          snap[s++] = draw.x0;
          snap[s++] = draw.y0;
          if (draw.x0 === draw.x1 && draw.y0 === draw.y1) {
            // dot
            ctx.arc(draw.x0 * scl, draw.y0 * scl, pen.width * 0.75, 0, 6.2832);
            ctx.fill();
            snap[s++] = draw.x0;
            snap[s++] = draw.y0;
          } else {
            // line
            ctx.moveTo(draw.x0 * scl, draw.y0 * scl);
            ctx.lineTo(draw.x1 * scl, draw.y1 * scl);
            snap[s++] = draw.x1;
            snap[s++] = draw.y1;
          }
          ctx.stroke();
        }
        this.snapN = vector_draw_cnt;

        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = "source-over";
        //this.ctx.putImageData(this.imageData, 0, 0);

        if (typeof crt !== "undefined") crt.request();
    }

    this.init = function( vecx, canv )
    {
        this.vecx = vecx;

        // Set up the dimensions
        this.screen_x = Globals.SCREEN_X_DEFAULT;
        this.screen_y = Globals.SCREEN_Y_DEFAULT;
        //this.lPitch = this.bytes_per_pixel * this.screen_x;

        this.osint_defaults();

        // Graphics
        this.canvas = canv; // DrSnuggles: no more fixed DOM names
        this.ctx = this.canvas.getContext('2d', { alpha: false });
        //this.imageData = this.ctx.getImageData(0, 0, this.screen_x, this.screen_y);
        //this.data = this.imageData.data;

        /* set alpha to opaque */
        /*
        for( var i = 3; i < this.imageData.data.length - 3; i += 4 )
        {
            this.imageData.data[i] = 0xFF;
        }
        */
        /* determine a set of colors to use based */
        //this.osint_gencolors();
        this.osint_clearscreen();
    }
}

//Globals.osint = new osint();
