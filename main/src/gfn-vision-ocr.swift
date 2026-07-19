import AppKit
import Foundation
import Vision

struct RecognizedLine: Codable {
    let text: String
    let confidence: Float
    let x: Double
    let y: Double
    let width: Double
    let height: Double
}

struct RecognitionOutput: Codable {
    let imageWidth: Int
    let imageHeight: Int
    let lines: [RecognizedLine]
}

struct RecognitionError: Codable {
    let error: String
}

func writeJSON<T: Encodable>(_ value: T, exitCode: Int32 = 0) -> Never {
    do {
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.withoutEscapingSlashes]
        FileHandle.standardOutput.write(try encoder.encode(value))
        FileHandle.standardOutput.write(Data("\n".utf8))
    } catch {
        FileHandle.standardError.write(Data("Failed to encode OCR output: \(error)\n".utf8))
        exit(2)
    }
    exit(exitCode)
}

guard CommandLine.arguments.count == 2 else {
    writeJSON(RecognitionError(error: "Expected a screenshot path"), exitCode: 2)
}

let screenshotPath = CommandLine.arguments[1]
guard let image = NSImage(contentsOfFile: screenshotPath) else {
    writeJSON(RecognitionError(error: "Unable to open screenshot"), exitCode: 3)
}

var proposedRect = NSRect(origin: .zero, size: image.size)
guard let cgImage = image.cgImage(forProposedRect: &proposedRect, context: nil, hints: nil) else {
    writeJSON(RecognitionError(error: "Unable to decode screenshot"), exitCode: 4)
}

let request = VNRecognizeTextRequest()
request.recognitionLevel = .accurate
request.recognitionLanguages = ["en-US"]
request.usesLanguageCorrection = true
request.minimumTextHeight = 0.006

do {
    let handler = VNImageRequestHandler(cgImage: cgImage, orientation: .up)
    try handler.perform([request])
} catch {
    writeJSON(RecognitionError(error: "Vision OCR failed: \(error.localizedDescription)"), exitCode: 5)
}

let lines = (request.results ?? []).compactMap { observation -> RecognizedLine? in
    guard let candidate = observation.topCandidates(1).first else { return nil }
    let box = observation.boundingBox
    return RecognizedLine(
        text: candidate.string,
        confidence: candidate.confidence,
        x: box.origin.x,
        y: box.origin.y,
        width: box.size.width,
        height: box.size.height
    )
}.sorted { lhs, rhs in
    let rowTolerance = max(lhs.height, rhs.height) * 0.45
    if abs(lhs.y - rhs.y) <= rowTolerance {
        return lhs.x < rhs.x
    }
    return lhs.y > rhs.y
}

writeJSON(RecognitionOutput(
    imageWidth: cgImage.width,
    imageHeight: cgImage.height,
    lines: lines
))
