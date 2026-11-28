package com.pmh.platform.api;

import jakarta.servlet.http.HttpServletRequest;
import java.net.URI;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.resource.NoResourceFoundException;
import org.springframework.web.HttpRequestMethodNotSupportedException;

@RestControllerAdvice
public class ProblemAdvice {
    private static final Logger LOG = LoggerFactory.getLogger(ProblemAdvice.class);

    public static ProblemDetail problem(int status, String detail, HttpServletRequest request) {
        ProblemDetail result = ProblemDetail.forStatusAndDetail(HttpStatusCode.valueOf(status), detail);
        result.setType(URI.create("about:blank"));
        result.setInstance(URI.create(request.getRequestURI()));
        result.setProperty("correlationId", request.getAttribute(CorrelationFilter.ATTRIBUTE));
        return result;
    }

    @ExceptionHandler(ResponseStatusException.class)
    ProblemDetail status(ResponseStatusException ex, HttpServletRequest request) {
        return problem(ex.getStatusCode().value(), ex.getReason(), request);
    }
    @ExceptionHandler({MethodArgumentNotValidException.class, HttpMessageNotReadableException.class})
    ProblemDetail invalid(Exception ex, HttpServletRequest request) {
        return problem(400, "Request failed validation", request);
    }
    @ExceptionHandler(AccessDeniedException.class)
    ProblemDetail forbidden(AccessDeniedException ex, HttpServletRequest request) {
        return problem(403, "Insufficient authority", request);
    }
    @ExceptionHandler(NoResourceFoundException.class)
    ProblemDetail missing(NoResourceFoundException ex, HttpServletRequest request) {
        return problem(404, "Resource not found", request);
    }
    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    ProblemDetail method(HttpRequestMethodNotSupportedException ex, HttpServletRequest request) {
        return problem(405, "Method not allowed", request);
    }
    @ExceptionHandler(Exception.class)
    ProblemDetail unexpected(Exception ex, HttpServletRequest request) {
        // Never log bodies, credentials, connection strings or exception messages.
        LOG.error("Unhandled platform failure type={}", ex.getClass().getSimpleName());
        return problem(500, "An unexpected error occurred", request);
    }
}
