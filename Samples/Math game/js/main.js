var itemCode = "MA_G04_MA_U01_ACT02";
var scormVersion = "1.2";
var callSucceeded;
var scorm = pipwerks.SCORM;
var _noteID;

var canvas, stage, exportRoot, anim_container, dom_overlay_container, fnStartAnimation;

$(window).resize(function() {

    if ($("#tbNumbers").css("visibility") == "visible") {
        setTimeout(resizing, 150);

    }

});

function resizing() {
    if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)) {
        console.log($("#canvas").width());
        $("#tbNumbers").css("top", $("#canvas").height() * 0.39);
        $("#tbNumbers").css("left", $("#canvas").width() * 0.4);
        $("#tbNumbers").css("width", $("#canvas").width() * 0.2);
    }
}

function init() {
    canvas = document.getElementById("canvas");
    canvas.setAttribute("tabindex", 0);
    anim_container = document.getElementById("animation_container");
    dom_overlay_container = document.getElementById("dom_overlay_container");
    var comp = AdobeAn.getComposition("E4FB480044D405419704D2C3399878EB");
    var lib = comp.getLibrary();
    var loader = new createjs.LoadQueue(false);
    loader.installPlugin(createjs.Sound);
    loader.addEventListener("fileload", function(evt) {
        handleFileLoad(evt, comp)
    });
    loader.addEventListener("complete", function(evt) {
        handleComplete(evt, comp)
    });
    var lib = comp.getLibrary();
    loader.addEventListener("progress", handleProgress);
    loader.loadManifest(lib.properties.manifest);

    window.addEventListener('resize', resizeLoader);

    //---------------------------------


    scorm.version = scormVersion;
    //show("Initializing course.");

    callSucceeded = scorm.init();

    // makeFullScreen();

    if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)) {
        document.getElementById('animation_container').addEventListener('fullscreenchange', (event) => {


            if (document.fullscreenElement) {

            } else {

                $("#fullScreenDiv").css("visibility", "visible");

            }
        });
    }



    $("#fullScreenDiv").click(function(event) {
        $("#fullScreenDiv").css("visibility", "hidden");
        makeFullScreen();
    });

    $("#saveBtn").click(function(event) {
        addNote();
    });

    $("#closeBtn").click(function(event) {
        document.getElementById("noteDiv").style.visibility = "hidden";
    });

    $("#noteText").on("input", function() {
        //$("#noteFeedback").css("opacity", 0);

    });

}


function resizeLoader() {
    document.getElementById("_preload_div_").style.width = window.width + "px";
    document.getElementById("_preload_div_").style.height = window.height + "px";
}

function handleProgress(evt) {

    document.getElementById("_preload_div_").style.width = window.width + "px";
    document.getElementById("_preload_div_").style.height = window.height + "px";

    document.getElementById('loaderPercentage').innerHTML = Math.round(evt.progress * 100) + "%";
    //console.log(Math.round(evt.progress * 100) + "%");

}

function handleFileLoad(evt, comp) {
    var images = comp.getImages();
    if (evt && (evt.item.type == "image")) {
        images[evt.item.id] = evt.result;
    }
}

function handleComplete(evt, comp) {
    //This function is always called, irrespective of the content. You can use the variable "stage" after it is created in token create_stage.
    var lib = comp.getLibrary();
    var ss = comp.getSpriteSheet();
    var queue = evt.target;
    var ssMetadata = lib.ssMetadata;
    for (i = 0; i < ssMetadata.length; i++) {
        ss[ssMetadata[i].name] = new createjs.SpriteSheet({
            "images": [queue.getResult(ssMetadata[i].name)],
            "frames": ssMetadata[i].frames
        })
    }
    var preloaderDiv = document.getElementById("_preload_div_");
    preloaderDiv.style.display = 'none';
    dom_overlay_container.style.display = canvas.style.display = 'block';
    exportRoot = new lib.game01();
    stage = new lib.Stage(canvas);
    stage.enableMouseOver();
    //Registers the "tick" event listener.
    fnStartAnimation = function() {
            stage.addChild(exportRoot);
            createjs.Ticker.setFPS(lib.properties.fps);
            createjs.Ticker.addEventListener("tick", stage)
            stage.addEventListener("tick", handleTick)

            function getProjectionMatrix(container, totalDepth) {
                var focalLength = 528.25;
                var projectionCenter = {
                    x: lib.properties.width / 2,
                    y: lib.properties.height / 2
                };
                var scale = (totalDepth + focalLength) / focalLength;
                var scaleMat = new createjs.Matrix2D;
                scaleMat.a = 1 / scale;
                scaleMat.d = 1 / scale;
                var projMat = new createjs.Matrix2D;
                projMat.tx = -projectionCenter.x;
                projMat.ty = -projectionCenter.y;
                projMat = projMat.prependMatrix(scaleMat);
                projMat.tx += projectionCenter.x;
                projMat.ty += projectionCenter.y;
                return projMat;
            }

            function handleTick(event) {
                var cameraInstance = exportRoot.___camera___instance;
                if (cameraInstance !== undefined && cameraInstance.pinToObject !== undefined) {
                    cameraInstance.x = cameraInstance.pinToObject.x + cameraInstance.pinToObject.pinOffsetX;
                    cameraInstance.y = cameraInstance.pinToObject.y + cameraInstance.pinToObject.pinOffsetY;
                    if (cameraInstance.pinToObject.parent !== undefined && cameraInstance.pinToObject.parent.depth !== undefined)
                        cameraInstance.depth = cameraInstance.pinToObject.parent.depth + cameraInstance.pinToObject.pinOffsetZ;
                }
                applyLayerZDepth(exportRoot);
            }

            function applyLayerZDepth(parent) {
                var cameraInstance = parent.___camera___instance;
                var focalLength = 528.25;
                var projectionCenter = {
                    'x': 0,
                    'y': 0
                };
                if (parent === exportRoot) {
                    var stageCenter = {
                        'x': lib.properties.width / 2,
                        'y': lib.properties.height / 2
                    };
                    projectionCenter.x = stageCenter.x;
                    projectionCenter.y = stageCenter.y;
                }
                for (child in parent.children) {
                    var layerObj = parent.children[child];
                    if (layerObj == cameraInstance)
                        continue;
                    applyLayerZDepth(layerObj, cameraInstance);
                    if (layerObj.layerDepth === undefined)
                        continue;
                    if (layerObj.currentFrame != layerObj.parent.currentFrame) {
                        layerObj.gotoAndPlay(layerObj.parent.currentFrame);
                    }
                    var matToApply = new createjs.Matrix2D;
                    var cameraMat = new createjs.Matrix2D;
                    var totalDepth = layerObj.layerDepth ? layerObj.layerDepth : 0;
                    var cameraDepth = 0;
                    if (cameraInstance && !layerObj.isAttachedToCamera) {
                        var mat = cameraInstance.getMatrix();
                        mat.tx -= projectionCenter.x;
                        mat.ty -= projectionCenter.y;
                        cameraMat = mat.invert();
                        cameraMat.prependTransform(projectionCenter.x, projectionCenter.y, 1, 1, 0, 0, 0, 0, 0);
                        cameraMat.appendTransform(-projectionCenter.x, -projectionCenter.y, 1, 1, 0, 0, 0, 0, 0);
                        if (cameraInstance.depth)
                            cameraDepth = cameraInstance.depth;
                    }
                    if (layerObj.depth) {
                        totalDepth = layerObj.depth;
                    }
                    //Offset by camera depth
                    totalDepth -= cameraDepth;
                    if (totalDepth < -focalLength) {
                        matToApply.a = 0;
                        matToApply.d = 0;
                    } else {
                        if (layerObj.layerDepth) {
                            var sizeLockedMat = getProjectionMatrix(parent, layerObj.layerDepth);
                            if (sizeLockedMat) {
                                sizeLockedMat.invert();
                                matToApply.prependMatrix(sizeLockedMat);
                            }
                        }
                        matToApply.prependMatrix(cameraMat);
                        var projMat = getProjectionMatrix(parent, totalDepth);
                        if (projMat) {
                            matToApply.prependMatrix(projMat);
                        }
                    }
                    layerObj.transformMatrix = matToApply;
                }
            }
        }
        //Code to support hidpi screens and responsive scaling.
    function makeResponsive(isResp, respDim, isScale, scaleType) {
        var lastW, lastH, lastS = 1;
        window.addEventListener('resize', resizeCanvas);
        resizeCanvas();

        function resizeCanvas() {
            var w = lib.properties.width,
                h = lib.properties.height;
            var iw = window.innerWidth,
                ih = window.innerHeight;
            var pRatio = window.devicePixelRatio || 1,
                xRatio = iw / w,
                yRatio = ih / h,
                sRatio = 1;
            if (isResp) {
                if ((respDim == 'width' && lastW == iw) || (respDim == 'height' && lastH == ih)) {
                    sRatio = lastS;
                } else if (!isScale) {
                    if (iw < w || ih < h)
                        sRatio = Math.min(xRatio, yRatio);
                } else if (scaleType == 1) {
                    sRatio = Math.min(xRatio, yRatio);
                } else if (scaleType == 2) {
                    sRatio = Math.max(xRatio, yRatio);
                }
            }
            canvas.width = w * pRatio * sRatio;
            canvas.height = h * pRatio * sRatio;
            canvas.style.width = anim_container.style.width = dom_overlay_container.style.width = preloaderDiv.style.width = w * sRatio + 'px';
            canvas.style.height = anim_container.style.height = dom_overlay_container.style.height = preloaderDiv.style.height = h * sRatio + 'px';
            stage.scaleX = pRatio * sRatio;
            stage.scaleY = pRatio * sRatio;
            lastW = iw;
            lastH = ih;
            lastS = sRatio;
            stage.tickOnUpdate = false;
            stage.update();
            stage.tickOnUpdate = true;
        }
    }
    makeResponsive(true, 'both', true, 1);
    AdobeAn.compositionLoaded(lib.properties.id);
    fnStartAnimation();
}

function playSound(id, loop) {
    return createjs.Sound.play(id, createjs.Sound.INTERRUPT_EARLY, 0, 0, loop);
}

function isNumber(evt) {
    var iKeyCode = (evt.which) ? evt.which : evt.keyCode
    if (iKeyCode != 46 && iKeyCode > 31 && (iKeyCode < 48 || iKeyCode > 57))
        return false;
    return true;
}



function updateValue(e) {
    console.log(e.target.value);
    e.target.value = toIndiaDigits(e.target.value);
}

function toIndiaDigits(_s) {

    var id = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    return String(_s).replace(/[0-9]/g, function(w) {
        return id[+w]
    });
}


function openNote(_noteID) {


    noteID = _noteID;
    document.getElementById("noteDiv").style.visibility = "visible";

    var _json;

    var obj;
    var _notesContent;

    if (callSucceeded) {
        _notesContent = get('cmi.suspend_data');
    } else {
        _notesContent = localStorage.getItem(itemCode + "_note");
    }

    console.log(_notesContent);


    if (_notesContent != null && _notesContent != undefined && _notesContent != "undefined" && _notesContent != "") {
        obj = JSON.parse(_notesContent);

    } else {
        obj = JSON.parse("{}");
    }

    console.log(obj);

    var _notesValues = Object.keys(obj).map(function(e) {
        return obj[e]
    })
    var _exist = false;
    for (i = 0; i < Object.keys(obj).length; i++) {

        if (_notesValues[i].name == noteID) {
            $("#noteText").val(_notesValues[i].text.replace(new RegExp('<br />', 'g'), '\n'));
            _exist = true;
            break;
        }
    }

    if (!_exist) {
        $("#noteText").val("");
    }


}

function addNote() {
    event.preventDefault();

    var _noteData;
    if ($("#noteText").val().trim() == "") {
        _noteData = "";
    } else {
        _noteData = $("#noteText").val().replace(/\n/g, '<br />').replace(/"/g, "'");
    }

    //console.log(_noteData);

    var _json;

    var obj;
    var _notesContent;

    if (callSucceeded) {
        _notesContent = get('cmi.suspend_data');
    } else {
        _notesContent = localStorage.getItem(itemCode + "_note");
    }



    if (_notesContent != null && _notesContent != undefined && _notesContent != "undefined" && _notesContent != "") {
        obj = JSON.parse(_notesContent);

    } else {
        obj = JSON.parse("{}");
    }



    if (obj[noteID] != undefined && obj[noteID] != null) {
        obj[noteID].text = _noteData;

    } else {

        obj[noteID] = JSON.parse('{"name":"' + noteID + '","text":"' + _noteData + '"}');
    }


    _json = JSON.stringify(obj);

    var _success;

    if (callSucceeded) {
        set("cmi.suspend_data", _json);

        if (get("cmi.suspend_data") == _json) {
            _success = true;
        }
        pipwerks.SCORM.data.save();
    } else {
        localStorage.setItem(itemCode + "_note", _json);
        if (localStorage.getItem(itemCode + "_note") == _json) {
            _success = true;
        }
    }

    if (_success) {
        alert("تم الحفظ");
    }
}


function recordScore(_score) {
    if (callSucceeded) {
        if (scormVersion == "1.2") {
            set('cmi.core.score.raw', Number(_score));
            set('cmi.core.score.min', 0);
            set('cmi.core.score.max', 100);
        } else if (scormVersion == "2004") {
            set('cmi.score.raw', Number(_score));
            set('cmi.score.min', 0);
            set('cmi.score.max', 100);
            set('cmi.score.scaled', Number(_score) / 100);
        }
        pipwerks.SCORM.data.save();
    }
}


function disableCanvas() {
    $("#canvas").css("pointer-events", "none");
}


function enableCanvas() {
    $("#canvas").css("pointer-events", "auto");
}


function makeFullScreen() {
    if (
        document.fullscreenElement ||
        document.webkitFullscreenElement ||
        document.mozFullScreenElement ||
        document.msFullscreenElement
    ) {
        if (document.exitFullscreen) {
            document.exitFullscreen();
        } else if (document.mozCancelFullScreen) {
            document.mozCancelFullScreen();
        } else if (document.webkitExitFullscreen) {
            document.webkitExitFullscreen();
        } else if (document.msExitFullscreen) {
            document.msExitFullscreen();
        }
    } else {
        element = $('#animation_container').get(0);
        if (element.requestFullscreen) {
            element.requestFullscreen();
        } else if (element.mozRequestFullScreen) {
            element.mozRequestFullScreen();
        } else if (element.webkitRequestFullscreen) {
            element.webkitRequestFullscreen(Element.ALLOW_KEYBOARD_INPUT);
        } else if (element.msRequestFullscreen) {
            element.msRequestFullscreen();
        }
    }
}

//--------------------------------------


function set(param, value) {

    scorm.set(param, value);

}


function get(param) {

    var value = scorm.get(param);

    //show("Received: '" + value + "'");
    //console.log(param);
    //alert(value);
    return value;
}


function complete() {

    if (scormVersion == "1.2") {
        scorm.set("cmi.core.lesson_status", "completed");
    } else if (scormVersion == "2004") {
        scorm.set("cmi.completion_status", "completed");
    }
    pipwerks.SCORM.data.save();

}


function end() {
    scorm.quit();
}


function show(msg) {

    var debugText = document.getElementById("debugText");
    if (debugText) {
        debugText.innerHTML += msg + "<br/>";
    }

    //Can also show data using pipwerks.UTILS.trace
    pipwerks.UTILS.trace(msg);
}
//---------------------------